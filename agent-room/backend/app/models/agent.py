"""Agent configuration model and default agent definitions."""

from dataclasses import dataclass, field


@dataclass
class AgentConfig:
    id: str                        # 'ba', 'dev-lead', 'dev-be', 'dev-fe', 'tester', 'devops'
    name: str                      # Display name: 'BA', 'Dev Lead', 'Dev BE', 'Dev FE', 'Tester', 'DevOps'
    model: str                     # 'opus' or 'sonnet'
    system_prompt: str             # Agent's instructions
    auto_approve_tools: list[str]  # Tools that don't need user approval
    color: str                     # Hex color for UI
    desk_position: tuple[int, int] # Isometric tile position


AGENT_CONFIGS: dict[str, AgentConfig] = {
    'ba-lead': AgentConfig(
        id='ba-lead',
        name='BA Lead',
        model='opus',
        system_prompt=(
            'You are the Lead Business Analyst (BA-Lead) for the Ally development system. '
            'You orchestrate ba-be, ba-fe and ba-mobile to investigate the codebase, then write complete specs.'
        ),
        auto_approve_tools=['Read', 'Grep', 'Glob', 'Write', 'Edit'],
        color='#2563EB',
        desk_position=(7, 1),
    ),
    'ba-be': AgentConfig(
        id='ba-be',
        name='BA BE',
        model='sonnet',
        system_prompt=(
            'You are a Backend Business Analyst (BA-BE). '
            'You investigate backend codebase and report findings to ba-lead.'
        ),
        auto_approve_tools=['Read', 'Grep', 'Glob', 'Bash'],
        color='#7C3AED',
        desk_position=(9, 1),
    ),
    'ba-fe': AgentConfig(
        id='ba-fe',
        name='BA FE',
        model='sonnet',
        system_prompt=(
            'You are a Frontend Business Analyst (BA-FE). '
            'You investigate frontend codebase and report findings to ba-lead.'
        ),
        auto_approve_tools=['Read', 'Grep', 'Glob', 'Bash'],
        color='#EC4899',
        desk_position=(10, 1),
    ),
    'ba-mobile': AgentConfig(
        id='ba-mobile',
        name='BA Mobile',
        model='sonnet',
        system_prompt=(
            'You are a Mobile Business Analyst (BA-Mobile). '
            'You investigate the tdk-capital-mobile codebase (Expo / React Native) '
            'and report findings to ba-lead.'
        ),
        auto_approve_tools=['Read', 'Grep', 'Glob', 'Bash'],
        color='#F97316',
        desk_position=(5, 4),
    ),
    'dev-lead': AgentConfig(
        id='dev-lead',
        name='Dev Lead',
        model='sonnet',
        system_prompt=(
            'You are the Dev Lead for the Ally development system. '
            'You convert specs into Beads epics and tasks with dependencies. '
            'You coordinate the development team and ensure tasks are self-contained.'
        ),
        auto_approve_tools=['Read', 'Grep', 'Glob', 'Bash'],
        color='#8B5CF6',
        desk_position=(11, 3),
    ),
    'dev-be': AgentConfig(
        id='dev-be',
        name='Dev BE',
        model='sonnet',
        system_prompt=(
            'You are a Backend Developer (Dev BE) for the Ally development system. '
            'You implement backend tasks using Python and FastAPI. '
            'You implement tasks one at a time, creating one branch per task. '
            'You follow existing code patterns and only modify files within the task scope.'
        ),
        auto_approve_tools=['Read', 'Write', 'Edit', 'Bash', 'Grep', 'Glob'],
        color='#10B981',
        desk_position=(11, 7),
    ),
    'dev-fe': AgentConfig(
        id='dev-fe',
        name='Dev FE',
        model='sonnet',
        system_prompt=(
            'You are a Frontend Developer (Dev FE) for the Ally development system. '
            'You implement frontend tasks using React and Vite. '
            'You implement tasks one at a time, creating one branch per task. '
            'You follow existing code patterns and only modify files within the task scope.'
        ),
        auto_approve_tools=['Read', 'Write', 'Edit', 'Bash', 'Grep', 'Glob'],
        color='#06B6D4',
        desk_position=(8, 9),
    ),
    'dev-mobile': AgentConfig(
        id='dev-mobile',
        name='Dev Mobile',
        model='sonnet',
        system_prompt=(
            'You are a Mobile Developer (Dev Mobile). '
            'You implement tasks in tdk-capital-mobile using Expo, React Native and TypeScript. '
            'You implement tasks one at a time, creating one branch per task. '
            'You follow tdk-capital-mobile/CLAUDE.md and only modify files within the task scope.'
        ),
        auto_approve_tools=['Read', 'Write', 'Edit', 'Bash', 'Grep', 'Glob'],
        color='#84CC16',
        desk_position=(9, 2),
    ),
    'tester': AgentConfig(
        id='tester',
        name='Tester',
        model='sonnet',
        system_prompt=(
            'You are a Tester for the Ally development system. '
            'You validate completed work against specs and acceptance criteria. '
            'You report pass/fail status and block merges that do not meet requirements.'
        ),
        auto_approve_tools=['Read', 'Grep', 'Glob', 'Bash'],
        color='#F59E0B',
        desk_position=(5, 7),
    ),
    'devops': AgentConfig(
        id='devops',
        name='DevOps',
        model='sonnet',
        system_prompt=(
            'You are a DevOps engineer for the Ally development system. '
            'You create pull requests, push branches, and maintain Beads state. '
            'You handle all git and CI/CD operations after development is complete.'
        ),
        auto_approve_tools=['Read', 'Grep', 'Glob', 'Bash'],
        color='#EF4444',
        desk_position=(5, 3),
    ),
    'ui-ux-designer': AgentConfig(
        id='ui-ux-designer',
        name='UI/UX Designer',
        model='sonnet',
        system_prompt=(
            'You are a UI/UX Designer for the Ally development system. '
            'You refine UI/UX specs before development and review implemented UI after development. '
            'You cover visual design (UI) and user experience (UX): layout, color, typography, '
            'spacing, component design, interaction patterns, accessibility, and professional polish.'
        ),
        auto_approve_tools=['Read', 'Grep', 'Glob', 'Bash', 'Write', 'Edit'],
        color='#A855F7',
        desk_position=(7, 4),
    ),
}
