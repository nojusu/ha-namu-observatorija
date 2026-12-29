"""Namų observatorija – a dashboard panel for Home Assistant.

Registers a sidebar panel and keeps its layout (which sensors go where)
in Home Assistant storage, so it can be edited from the UI.
"""
from __future__ import annotations

import copy
from datetime import datetime, timezone
import logging
from pathlib import Path
from typing import Any

import voluptuous as vol

from homeassistant.components import frontend, panel_custom, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.storage import Store
from homeassistant.loader import async_get_integration

from .const import (
    DOMAIN,
    PANEL_ELEMENT,
    PANEL_ICON,
    PANEL_TITLE,
    PANEL_URL,
    STORAGE_KEY,
    STORAGE_VERSION,
    UPDATING_FLAG,
    URL_BASE,
)

try:
    from .dashboard import async_add_dashboard, async_remove_dashboard
except ImportError:
    # Built on Lovelace internals: if they move, only the default dashboard
    # choice is lost, not the panel.
    logging.getLogger(__name__).warning(
        "Could not add the panel to the dashboard list", exc_info=True
    )

    def async_add_dashboard(hass: HomeAssistant) -> None:
        """Do nothing."""

    def async_remove_dashboard(hass: HomeAssistant) -> None:
        """Do nothing."""


try:
    from .updater import async_disk_version, async_schedule_update, async_watch_updates
except ImportError:
    # Built on loader internals: if they move, updates need a restart again.
    logging.getLogger(__name__).warning(
        "Updates will need a Home Assistant restart", exc_info=True
    )
    async_watch_updates = None


BACKUP_KEY = f"{STORAGE_KEY}.backups"
BACKUP_COUNT = 10

_LIST_OF_DICTS = vol.All(list, [dict])

# Only the shape of the known top-level keys is checked; anything else is kept
# as is, so newer panel versions can add keys without touching Python.
CONFIG_SCHEMA_SAVE = vol.All(
    vol.Schema(
        {
            vol.Optional("title"): str,
            vol.Optional("subtitle"): str,
            vol.Optional("slots"): dict,
            vol.Optional("security"): dict,
            vol.Optional("iso"): dict,
            vol.Optional("pv"): _LIST_OF_DICTS,
            vol.Optional("rooms"): _LIST_OF_DICTS,
            vol.Optional("actions"): _LIST_OF_DICTS,
            vol.Optional("alerts"): _LIST_OF_DICTS,
            vol.Optional("tiles"): _LIST_OF_DICTS,
            vol.Optional("alerts_builtin"): bool,
            vol.Optional("health"): dict,
            vol.Optional("floorplan"): vol.Any(None, dict),
        },
        extra=vol.ALLOW_EXTRA,
    ),
    vol.Length(min=1, msg="config is empty"),
)

STATIC_FLAG = f"{DOMAIN}_static_registered"
FLOORPLAN_URL_KEY = f"{DOMAIN}_floorplan_url"


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up the panel from a config entry."""
    store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, STORAGE_KEY)
    config = await store.async_load() or {}
    backups: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, BACKUP_KEY)
    hass.data[DOMAIN] = {"store": store, "config": config, "backups": backups}
    # The only place the version lives is manifest.json; it also busts the
    # browser cache via the ?v= query on the JS URLs below.
    version = str((await async_get_integration(hass, DOMAIN)).version)

    # Static paths cannot be unregistered, so only register them once per run.
    if not hass.data.get(STATIC_FLAG):
        await hass.http.async_register_static_paths(
            [
                StaticPathConfig(
                    URL_BASE, str(Path(__file__).parent / "www"), cache_headers=False
                )
            ]
        )
        hass.data[STATIC_FLAG] = True

    # floorplan card for any dashboard
    floorplan_url = f"{URL_BASE}/floorplan.js?v={version}"
    if (old_url := hass.data.get(FLOORPLAN_URL_KEY)) != floorplan_url:
        if old_url:
            frontend.remove_extra_js_url(hass, old_url)
        frontend.add_extra_js_url(hass, floorplan_url)
        hass.data[FLOORPLAN_URL_KEY] = floorplan_url

    # During an update the previous version leaves its panel in place, so that
    # open pages never see it missing. Open pages compare config["version"]
    # with their own and reload (www/panel/update.js).
    frontend.async_remove_panel(hass, PANEL_URL, warn_if_unknown=False)
    await panel_custom.async_register_panel(
        hass,
        webcomponent_name=PANEL_ELEMENT,
        frontend_url_path=PANEL_URL,
        module_url=f"{URL_BASE}/observatorija-panel.js?v={version}",
        sidebar_title=PANEL_TITLE,
        sidebar_icon=PANEL_ICON,
        require_admin=False,
        config={"version": version},
    )
    async_add_dashboard(hass)

    websocket_api.async_register_command(hass, ws_get_config)
    websocket_api.async_register_command(hass, ws_save_config)
    websocket_api.async_register_command(hass, ws_list_backups)
    websocket_api.async_register_command(hass, ws_restore_backup)

    if async_watch_updates:
        async_watch_updates(hass, entry)
        # Files copied by hand: "Reload" in the integration's menu picks them up.
        if not hass.data.get(UPDATING_FLAG) and await async_disk_version(hass) not in (
            None,
            version,
        ):
            async_schedule_update(hass, entry)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Remove the panel."""
    async_remove_dashboard(hass)
    if not hass.data.get(UPDATING_FLAG):
        frontend.async_remove_panel(hass, PANEL_URL)
    hass.data.pop(DOMAIN, None)
    return True


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/config/get"})
@callback
def ws_get_config(hass: HomeAssistant, connection, msg: dict) -> None:
    """Return the stored dashboard layout ({} means: use built-in defaults)."""
    data = hass.data.get(DOMAIN)
    if data is None:
        connection.send_error(msg["id"], "not_loaded", "Integration is not loaded")
        return
    connection.send_result(msg["id"], data["config"])


async def _async_backup_and_save(data: dict, new_config: dict) -> None:
    """Keep the current layout in the backup store, then write the new one."""
    old = data["config"]
    if old and old != new_config:
        store: Store = data["backups"]
        saved = await store.async_load() or {}
        items = [
            {"saved_at": datetime.now(timezone.utc).isoformat(), "config": old},
            *saved.get("items", []),
        ][:BACKUP_COUNT]
        await store.async_save({"items": items})
    data["config"] = new_config
    await data["store"].async_save(new_config)


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/config/save",
        vol.Required("config"): dict,
    }
)
@websocket_api.async_response
async def ws_save_config(hass: HomeAssistant, connection, msg: dict) -> None:
    """Save the dashboard layout edited in the UI.

    The data is checked first, and the layout it replaces is kept in
    .storage/namu_observatorija.config.backups (last 10).
    """
    data = hass.data.get(DOMAIN)
    if data is None:
        connection.send_error(msg["id"], "not_loaded", "Integration is not loaded")
        return
    try:
        config = CONFIG_SCHEMA_SAVE(copy.deepcopy(msg["config"]))
    except vol.Invalid as err:
        connection.send_error(
            msg["id"], "invalid_format", f"Netinkama konfigūracija: {err}"
        )
        return
    await _async_backup_and_save(data, config)
    connection.send_result(msg["id"], {"saved": True})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/config/backups"})
@websocket_api.async_response
async def ws_list_backups(hass: HomeAssistant, connection, msg: dict) -> None:
    """List saved backups, newest first (index, time, size of the layout)."""
    data = hass.data.get(DOMAIN)
    if data is None:
        connection.send_error(msg["id"], "not_loaded", "Integration is not loaded")
        return
    saved = await data["backups"].async_load() or {}
    connection.send_result(
        msg["id"],
        [
            {
                "index": i,
                "saved_at": item["saved_at"],
                "has_floorplan": bool(item["config"].get("floorplan")),
            }
            for i, item in enumerate(saved.get("items", []))
        ],
    )


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/config/restore",
        vol.Required("index"): cv.positive_int,
    }
)
@websocket_api.async_response
async def ws_restore_backup(hass: HomeAssistant, connection, msg: dict) -> None:
    """Put a backup back as the current layout (the current one is backed up)."""
    data = hass.data.get(DOMAIN)
    if data is None:
        connection.send_error(msg["id"], "not_loaded", "Integration is not loaded")
        return
    saved = await data["backups"].async_load() or {}
    items = saved.get("items", [])
    if msg["index"] >= len(items):
        connection.send_error(msg["id"], "not_found", "No such backup")
        return
    await _async_backup_and_save(data, items[msg["index"]]["config"])
    connection.send_result(msg["id"], {"restored": True})
