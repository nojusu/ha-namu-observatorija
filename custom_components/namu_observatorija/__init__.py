"""Namų observatorija – a dashboard panel for Home Assistant.

Registers a sidebar panel and keeps its layout (which sensors go where)
in Home Assistant storage, so it can be edited from the UI.
"""
from __future__ import annotations

from pathlib import Path
from typing import Any

import voluptuous as vol

from homeassistant.components import frontend, panel_custom, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store
from homeassistant.loader import async_get_integration

from .const import (
    DOMAIN,
    PANEL_ELEMENT,
    PANEL_URL,
    STORAGE_KEY,
    STORAGE_VERSION,
    URL_BASE,
)

STATIC_FLAG = f"{DOMAIN}_static_registered"


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up the panel from a config entry."""
    store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, STORAGE_KEY)
    config = await store.async_load() or {}
    hass.data[DOMAIN] = {"store": store, "config": config}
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
        frontend.add_extra_js_url(hass, f"{URL_BASE}/floorplan.js?v={version}")

    await panel_custom.async_register_panel(
        hass,
        webcomponent_name=PANEL_ELEMENT,
        frontend_url_path=PANEL_URL,
        module_url=f"{URL_BASE}/observatorija-panel.js?v={version}",
        sidebar_title="Observatorija",
        sidebar_icon="mdi:home-analytics",
        require_admin=False,
        config={"version": version},
    )

    websocket_api.async_register_command(hass, ws_get_config)
    websocket_api.async_register_command(hass, ws_save_config)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Remove the panel."""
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


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/config/save",
        vol.Required("config"): dict,
    }
)
@websocket_api.async_response
async def ws_save_config(hass: HomeAssistant, connection, msg: dict) -> None:
    """Save the dashboard layout edited in the UI."""
    data = hass.data.get(DOMAIN)
    if data is None:
        connection.send_error(msg["id"], "not_loaded", "Integration is not loaded")
        return
    data["config"] = msg["config"]
    await data["store"].async_save(msg["config"])
    connection.send_result(msg["id"], {"saved": True})
