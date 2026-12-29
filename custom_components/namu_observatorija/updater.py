"""Take over a newly downloaded version without restarting Home Assistant.

Python keeps imported code in memory, so Home Assistant (Marketplace) and HACS
ask for a restart after every update by creating a "restart required" repair
issue. This integration has one config entry and no entities, so it can swap
its own code instead: unload the entry, import the new files, set it up again.
If anything goes wrong the old code is put back and the repair issue stays.
"""
from __future__ import annotations

import importlib
import json
import logging
from pathlib import Path
import sys
from types import ModuleType

from homeassistant import loader
from homeassistant.config_entries import ConfigEntry, ConfigEntryState
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.helpers import issue_registry as ir

from .const import DOMAIN, UPDATING_FLAG

_LOGGER = logging.getLogger(__name__)

# Who can download an update: Home Assistant's own Marketplace, or HACS.
INSTALLERS = ("marketplace", "hacs")
RESTART_ISSUE_PREFIX = "restart_required"
PACKAGE = f"{loader.PACKAGE_CUSTOM_COMPONENTS}.{DOMAIN}"
# Home Assistant prepares these only while it starts.
NEEDS_RESTART = ("dependencies", "after_dependencies", "requirements")


@callback
def _async_restart_issues(hass: HomeAssistant) -> list[tuple[str, str]]:
    """Return the issues that ask for a restart because of this integration."""
    return [
        (issue.domain, issue.issue_id)
        for issue in ir.async_get(hass).issues.values()
        if issue.active
        and issue.domain in INSTALLERS
        and issue.issue_domain == DOMAIN
        and issue.issue_id.startswith(RESTART_ISSUE_PREFIX)
        and not issue.issue_id.endswith("_uninstall")
    ]


@callback
def async_watch_updates(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Update as soon as an installer has finished writing the new files."""

    @callback
    def issue_changed(event: Event) -> None:
        # The issue is created last, when all the files are in place.
        if event.data["action"] == "create" and (
            event.data["domain"],
            event.data["issue_id"],
        ) in _async_restart_issues(hass):
            async_schedule_update(hass, entry)

    entry.async_on_unload(
        hass.bus.async_listen(
            ir.EVENT_REPAIRS_ISSUE_REGISTRY_UPDATED, issue_changed
        )
    )


@callback
def async_schedule_update(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Start the update. Not a task of the entry: those end when it unloads."""
    hass.async_create_task(_async_update(hass, entry), f"{DOMAIN} update")


async def _async_update(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Replace the running code with the one on disk."""
    if hass.data.get(UPDATING_FLAG):
        return
    hass.data[UPDATING_FLAG] = True
    try:
        # Also waits for a setup or reload that is still running.
        async with entry.setup_lock:
            if entry.state is ConfigEntryState.LOADED:
                await _async_replace(hass, entry)
    finally:
        hass.data.pop(UPDATING_FLAG, None)


async def _async_replace(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Unload, swap the code, set up; on failure go back to the old code."""
    old = await loader.async_get_integration(hass, DOMAIN)
    new = await hass.async_add_executor_job(_read_integration, hass)
    if new is None or new.version == old.version:
        return
    if any(old.manifest.get(k) != new.manifest.get(k) for k in NEEDS_RESTART):
        _LOGGER.warning("Version %s needs a Home Assistant restart", new.version)
        return

    if not await hass.config_entries.async_unload(entry.entry_id, _lock=False):
        _LOGGER.warning("Version %s needs a Home Assistant restart", new.version)
        return

    modules, components = _take_out(hass)
    _use_integration(hass, new)
    try:
        await hass.async_add_executor_job(importlib.invalidate_caches)
        await new.async_get_component()
        ok = await hass.config_entries.async_setup(entry.entry_id, _lock=False)
    except Exception:
        _LOGGER.exception("Could not load version %s", new.version)
        ok = False

    if ok:
        for domain, issue_id in _async_restart_issues(hass):
            ir.async_delete_issue(hass, domain, issue_id)
        _LOGGER.info("Updated from %s to %s", old.version, new.version)
        return

    _LOGGER.error(
        "Version %s could not be started, %s keeps running until a restart",
        new.version,
        old.version,
    )
    _take_out(hass)
    _use_integration(hass, old)
    sys.modules.update(modules)
    hass.data[loader.DATA_COMPONENTS].update(components)
    # A failed setup has to be unloaded before the entry can be set up again.
    await hass.config_entries.async_unload(entry.entry_id, _lock=False)
    await hass.config_entries.async_setup(entry.entry_id, _lock=False)


def _read_integration(hass: HomeAssistant) -> loader.Integration | None:
    """Read manifest.json from disk again (blocking)."""
    root = sys.modules[loader.PACKAGE_CUSTOM_COMPONENTS]
    return loader.Integration.resolve_from_root(hass, root, DOMAIN)


@callback
def _use_integration(hass: HomeAssistant, integration: loader.Integration) -> None:
    """Make the loader answer with this integration."""
    hass.data[loader.DATA_INTEGRATIONS][DOMAIN] = integration
    custom = hass.data.get(loader.DATA_CUSTOM_COMPONENTS)
    if isinstance(custom, dict):
        custom[DOMAIN] = integration


@callback
def _take_out(hass: HomeAssistant) -> tuple[dict[str, ModuleType], dict]:
    """Forget the imported code, so the next import reads the files. Returns it."""

    def pop_all(cache: dict, name: str) -> dict:
        keys = [k for k in cache if k == name or k.startswith(f"{name}.")]
        return {k: cache.pop(k) for k in keys}

    return (
        pop_all(sys.modules, PACKAGE),
        pop_all(hass.data[loader.DATA_COMPONENTS], DOMAIN),
    )


async def async_disk_version(hass: HomeAssistant) -> str | None:
    """Return the version in manifest.json on disk, None if it cannot be read."""

    def read() -> str | None:
        try:
            manifest = Path(__file__).with_name("manifest.json").read_text("utf-8")
            return json.loads(manifest).get("version")
        except (OSError, ValueError, AttributeError):
            return None

    return await hass.async_add_executor_job(read)
