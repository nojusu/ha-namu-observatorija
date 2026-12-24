"""List the panel among Home Assistant's dashboards.

The default dashboard pickers (user profile, Settings > Dashboards,
browser_mod) only offer what the "lovelace/dashboards/list" command returns,
and a custom panel is not in there. This adds an entry with the panel's URL to
that list. The page itself is still the custom panel, not a Lovelace view.
"""
from __future__ import annotations

import logging
from typing import Any

from homeassistant.components.lovelace.const import ConfigNotFound
from homeassistant.components.lovelace.dashboard import LovelaceConfig
from homeassistant.core import HomeAssistant, callback

from .const import PANEL_ICON, PANEL_TITLE, PANEL_URL

_LOGGER = logging.getLogger(__name__)


class PanelDashboard(LovelaceConfig):
    """Dashboard list entry that points at the custom panel."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Describe the panel the way a YAML dashboard is described."""
        super().__init__(
            hass,
            PANEL_URL,
            {
                # "yaml" makes the UI treat it as not editable or deletable.
                "mode": self.mode,
                "title": PANEL_TITLE,
                "icon": PANEL_ICON,
                "show_in_sidebar": True,
                "require_admin": False,
                "filename": "",
            },
        )

    @property
    def mode(self) -> str:
        """Return the dashboard mode."""
        return "yaml"

    async def async_get_info(self) -> dict[str, Any]:
        """Return info for system health."""
        return {"mode": self.mode, "views": 0}

    async def async_load(self, force: bool) -> dict[str, Any]:
        """There is no Lovelace config behind the panel."""
        raise ConfigNotFound

    async def async_json(self, force: bool) -> Any:
        """There is no Lovelace config behind the panel."""
        raise ConfigNotFound


def _dashboards(hass: HomeAssistant) -> dict | None:
    """Return Home Assistant's dashboards by URL, None if it stores them elsewhere."""
    return getattr(hass.data.get("lovelace"), "dashboards", None)


@callback
def async_add_dashboard(hass: HomeAssistant) -> None:
    """Add the panel to the dashboard list."""
    dashboards = _dashboards(hass)
    if dashboards is None:
        # Not a public API, so the panel must keep working without it.
        _LOGGER.warning("Could not add the panel to the dashboard list")
        return
    dashboards.setdefault(PANEL_URL, PanelDashboard(hass))


@callback
def async_remove_dashboard(hass: HomeAssistant) -> None:
    """Take the panel off the dashboard list."""
    dashboards = _dashboards(hass) or {}
    if isinstance(dashboards.get(PANEL_URL), PanelDashboard):
        del dashboards[PANEL_URL]
