"""Auto-discovery: walks the agents/ directory and loads metadata.yaml files."""
import logging
from pathlib import Path

from registry.agent_metadata import load_metadata_from_yaml
from registry.agent_registry import registry

logger = logging.getLogger(__name__)

# Canonical filenames each agent folder may use for its metadata file.
_METADATA_FILENAMES = ("metadata.yaml", "metdata.yaml")  # second covers typo in email_drafter


def discover_agents(agents_dir: Path) -> None:
    """
    Scan *agents_dir* for sub-folders that contain a metadata YAML file.
    For each one found, load the metadata and store it in the registry.
    Discovery does NOT register adapters — that is still done in register_agents.py.
    """
    if not agents_dir.is_dir():
        logger.warning("Agents directory not found: %s", agents_dir)
        return

    for agent_dir in sorted(agents_dir.iterdir()):
        if not agent_dir.is_dir():
            continue

        yaml_path = next(
            (agent_dir / name for name in _METADATA_FILENAMES if (agent_dir / name).exists()),
            None,
        )
        if yaml_path is None:
            logger.debug("No metadata file in %s — skipping", agent_dir.name)
            continue

        agent_id = agent_dir.name
        try:
            metadata = load_metadata_from_yaml(agent_id, yaml_path)
            # Only store metadata if the agent isn't already registered
            # (register_agents.py may have already set richer metadata).
            if registry.get_metadata(agent_id) is None:
                registry._metadata[agent_id] = metadata
            logger.info("Discovered agent: %s (%s)", agent_id, metadata.framework)
        except Exception as exc:
            logger.error("Failed to load metadata for %s: %s", agent_dir.name, exc)
