"""Constants for Namų observatorija."""
DOMAIN = "namu_observatorija"
URL_BASE = "/namu_observatorija_static"
PANEL_URL = "observatorija"
PANEL_TITLE = "Observatorija"
PANEL_ICON = "mdi:home-analytics"
PANEL_ELEMENT = "namu-observatorija-panel"
STORAGE_KEY = f"{DOMAIN}.config"
STORAGE_VERSION = 1
# hass.data key, set while a new version replaces the running one
UPDATING_FLAG = f"{DOMAIN}_updating"
