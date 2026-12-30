import { v4 as uuidv4 } from 'uuid';
import { useCanvasStore } from '@/store/canvasStore';
import { useFlowStore } from '@/store/flowStore';
import { useChatStore } from '@/store/chatStore';
import { CANVAS_PRESETS } from '@/lib/canvasTheme';
import { randomStickyColor } from '@/lib/utils';
import { newTimeline } from '@/lib/timeline';
import { newRoadmapColumns, newRoadmapRows } from '@/lib/dataTools';
import { newKnowledgeCard, type KnowledgeKind } from '@/lib/knowledgeCards';
import { deleteObject as dbDeleteObject, type CanvasObjectData, type CanvasState } from '@/lib/db';
import type { PaletteCommand } from './types';

function getViewportCenter(): { x: number; y: number } {
  const cam = useCanvasStore.getState().camera;
  return {
    x: (window.innerWidth / 2 - cam.x) / cam.zoom,
    y: (window.innerHeight / 2 - cam.y) / cam.zoom,
  };
}

function zoomCentered(nextZoom: number): void {
  const cam = useCanvasStore.getState().camera;
  const vw = window.innerWidth / 2;
  const vh = window.innerHeight / 2;
  const clamped = Math.min(Math.max(nextZoom, 0.1), 5);
  useCanvasStore.getState().setCamera({
    x: vw - (vw - cam.x) * (clamped / cam.zoom),
    y: vh - (vh - cam.y) * (clamped / cam.zoom),
    zoom: clamped,
  });
}

function fitAllBlocks(): void {
  const objs = useCanvasStore.getState().objects;
  if (objs.length === 0) return;
  const minX = Math.min(...objs.map((o) => o.x));
  const minY = Math.min(...objs.map((o) => o.y));
  const maxX = Math.max(...objs.map((o) => o.x + o.width));
  const maxY = Math.max(...objs.map((o) => o.y + o.height));
  const pad = 120;
  const zoom = Math.min(window.innerWidth / (maxX - minX + pad * 2), window.innerHeight / (maxY - minY + pad * 2), 1.2);
  useCanvasStore.getState().animateCamera(
    {
      x: window.innerWidth / 2 - (minX + (maxX - minX) / 2) * zoom,
      y: window.innerHeight / 2 - (minY + (maxY - minY) / 2) * zoom,
      zoom,
    },
    640
  );
}

function spawnKnowledge(kind: KnowledgeKind): void {
  const { x, y } = getViewportCenter();
  const card = newKnowledgeCard(kind, x - 165, y - 125);
  const created = useCanvasStore.getState().addObject(card);
  useCanvasStore.getState().setSelectedId(created.id);
}

function buildSelectionCommands(selectedCount: number): PaletteCommand[] {
  if (selectedCount < 2) return [];
  const store = useCanvasStore.getState;
  return [
    {
      id: 'batch-tidy',
      label: `Tidy ${selectedCount} Selected Blocks into Grid`,
      category: 'Selection',
      keywords: 'tidy grid arrange organize align multi',
      action: () => store().tidySelectedGrid(),
    },
    {
      id: 'batch-frame',
      label: `Wrap ${selectedCount} Selected Blocks in Frame`,
      category: 'Selection',
      keywords: 'wrap frame group section region multi',
      action: () => store().wrapSelectedInFrame(),
    },
    {
      id: 'batch-align-left',
      label: 'Align Selected Left',
      category: 'Selection',
      keywords: 'align left edge multi',
      action: () => store().alignSelected('left'),
    },
    {
      id: 'batch-align-center',
      label: 'Align Selected Center',
      category: 'Selection',
      keywords: 'align horizontal center multi',
      action: () => store().alignSelected('center'),
    },
    {
      id: 'batch-align-top',
      label: 'Align Selected Top',
      category: 'Selection',
      keywords: 'align top edge multi',
      action: () => store().alignSelected('top'),
    },
    {
      id: 'batch-duplicate',
      label: `Duplicate ${selectedCount} Selected Blocks`,
      category: 'Selection',
      keywords: 'duplicate clone copy multi',
      action: () => store().duplicateSelected(),
    },
    {
      id: 'batch-delete',
      label: `Delete ${selectedCount} Selected Blocks`,
      category: 'Selection',
      keywords: 'delete remove trash multi',
      action: () => {
        const ids = [...store().selectedIds];
        store().deleteSelected();
        ids.forEach((id) => {
          void dbDeleteObject(id);
        });
      },
    },
  ];
}

function buildKnowledgeCommands(): PaletteCommand[] {
  return [
    {
      id: 'knowledge-paper',
      label: 'Research Paper Card',
      subtitle: 'arXiv + Crossref abstract, citations & PDF link',
      category: 'Knowledge',
      keywords: 'paper arxiv research academic doi citation journal',
      action: () => spawnKnowledge('paper'),
    },
    {
      id: 'knowledge-book',
      label: 'Book Reading Card',
      subtitle: 'OpenLibrary cover, author & reading progress',
      category: 'Knowledge',
      keywords: 'book reading library author cover tracker',
      action: () => spawnKnowledge('book'),
    },
    {
      id: 'knowledge-ticker',
      label: 'Live FX / Crypto Ticker',
      subtitle: 'USD/INR, EUR/USD, BTC, ETH with 7-day sparkline',
      category: 'Knowledge',
      keywords: 'ticker fx currency crypto bitcoin usd inr price sparkline',
      action: () => spawnKnowledge('ticker'),
    },
    {
      id: 'knowledge-package',
      label: 'npm / PyPI Package Card',
      subtitle: 'Live version, weekly downloads & copy install',
      category: 'Knowledge',
      keywords: 'npm pypi package library python javascript version install',
      action: () => spawnKnowledge('package'),
    },
  ];
}

function buildCreateCommands(): PaletteCommand[] {
  const spawn = (partial: Partial<CanvasObjectData>, edit = false) => {
    const created = useCanvasStore.getState().addObject(partial);
    useCanvasStore.getState().setSelectedId(created.id);
    if (edit) useCanvasStore.getState().setEditingId(created.id);
  };

  return [
    {
      id: 'create-heading',
      label: 'Add Heading',
      category: 'Create',
      keywords: 'heading title h1 text',
      action: () => {
        const { x, y } = getViewportCenter();
        spawn({ type: 'heading', x: x - 200, y: y - 30, width: 400, height: 60, content: 'New Heading' }, true);
      },
    },
    {
      id: 'create-text',
      label: 'Add Text Block',
      category: 'Create',
      keywords: 'text note write paragraph markdown',
      action: () => {
        const { x, y } = getViewportCenter();
        spawn({ type: 'text', x: x - 220, y: y - 40, width: 440, height: 80, content: '' }, true);
      },
    },
    {
      id: 'create-sticky',
      label: 'Add Sticky Note',
      category: 'Create',
      keywords: 'sticky post-it note paper',
      action: () => {
        const { x, y } = getViewportCenter();
        spawn({ type: 'sticky', x: x - 100, y: y - 80, width: 200, height: 160, content: '', style: { color: randomStickyColor() } }, true);
      },
    },
    {
      id: 'create-card',
      label: 'Add Card',
      category: 'Create',
      keywords: 'card box panel note',
      action: () => {
        const { x, y } = getViewportCenter();
        spawn({ type: 'card', x: x - 150, y: y - 100, width: 300, height: 200, content: '' }, true);
      },
    },
    {
      id: 'create-todo',
      label: 'Add Checklist',
      category: 'Create',
      keywords: 'todo checklist task list',
      action: () => {
        const { x, y } = getViewportCenter();
        spawn({
          type: 'card',
          x: x - 160,
          y: y - 170,
          width: 320,
          height: 340,
          content: JSON.stringify([{ id: uuidv4(), text: '', done: false }]),
          style: { isTodo: true, todoTitle: 'todos' },
        });
      },
    },
    {
      id: 'create-timeline',
      label: 'Add Timeline',
      category: 'Create',
      keywords: 'timeline gantt roadmap schedule',
      action: () => {
        const { x, y } = getViewportCenter();
        spawn(newTimeline(x - 240, y - 140));
      },
    },
    {
      id: 'create-roadmap',
      label: 'Add Roadmap Table',
      category: 'Create',
      keywords: 'roadmap table kanban sprint tracker',
      action: () => {
        const { x, y } = getViewportCenter();
        spawn({
          type: 'card',
          x: x - 310,
          y: y - 180,
          width: 620,
          height: 360,
          content: '',
          style: { isRoadmap: true, roadmapTitle: 'Roadmap', roadmapColumns: newRoadmapColumns(), roadmapRows: newRoadmapRows() },
        });
      },
    },
    {
      id: 'create-code',
      label: 'Add Code Sandbox',
      category: 'Create',
      keywords: 'code editor sandbox programming snippet',
      action: () => {
        const { x, y } = getViewportCenter();
        spawn({
          type: 'card',
          x: x - 250,
          y: y - 150,
          width: 500,
          height: 300,
          content: '// Code block\nfunction hello() {\n  return "Mindspace";\n}',
          style: { isCode: true },
        });
      },
    },
    {
      id: 'create-mermaid',
      label: 'Add Diagram (Mermaid)',
      category: 'Create',
      keywords: 'mermaid diagram flowchart architecture sequence',
      action: () => {
        const { x, y } = getViewportCenter();
        spawn({
          type: 'card',
          x: x - 220,
          y: y - 150,
          width: 440,
          height: 300,
          content: 'graph TD\n  A[Idea] --> B[Prototype]\n  B --> C[Launch]',
          style: { isMermaid: true },
        });
      },
    },
    {
      id: 'create-weather',
      label: 'Add Weather Card',
      category: 'Create',
      keywords: 'weather forecast live temperature',
      action: () => {
        const { x, y } = getViewportCenter();
        spawn({ type: 'card', x: x - 140, y: y - 95, width: 280, height: 190, content: '', style: { isWeather: true } });
      },
    },
    {
      id: 'create-map',
      label: 'Add Interactive Map',
      category: 'Create',
      keywords: 'map location geography place pin',
      action: () => {
        const { x, y } = getViewportCenter();
        spawn({ type: 'card', x: x - 200, y: y - 150, width: 400, height: 300, content: '', style: { isMap: true } });
      },
    },
  ];
}

function buildToolAndWorkspaceCommands(): PaletteCommand[] {
  const store = useCanvasStore.getState;
  return [
    { id: 'tool-select', label: 'Select Mode', shortcut: 'V', category: 'Tools', keywords: 'select pointer cursor mode', action: () => store().setMode('select') },
    { id: 'tool-draw', label: 'Draw / Sketch Mode', shortcut: 'D', category: 'Tools', keywords: 'draw pen sketch freehand ink', action: () => store().setMode('draw') },
    { id: 'tool-text', label: 'Text Mode', shortcut: 'T', category: 'Tools', keywords: 'text type write mode', action: () => store().setMode('text') },
    { id: 'tool-shape', label: 'Shape Tool', shortcut: 'S', category: 'Tools', keywords: 'shape square circle rectangle geometry', action: () => store().setMode('shape') },
    { id: 'tool-arrow', label: 'Arrow Tool', shortcut: 'A', category: 'Tools', keywords: 'arrow line vector draw', action: () => store().setMode('arrow') },
    { id: 'tool-frame', label: 'Frame / Region Tool', shortcut: 'R', category: 'Tools', keywords: 'frame region section group slide', action: () => store().setMode('frame') },
    { id: 'tool-connector', label: 'Connector Links', category: 'Tools', keywords: 'connector link edge wire', action: () => store().setMode('connector') },
    { id: 'tool-textpath', label: 'Text on a Path', category: 'Tools', keywords: 'text path curve bend warp', action: () => store().setMode('textpath') },
    { id: 'tool-brainstorm', label: 'Brainstorm Kit', category: 'Tools', keywords: 'brainstorm pin thread board', action: () => store().setMode('brainstorm') },
    { id: 'tool-pan', label: 'Pan Mode', shortcut: 'Space', category: 'Tools', keywords: 'pan hand move viewport', action: () => store().setMode('pan') },
    { id: 'ws-fit', label: 'Zoom to Fit All Blocks', shortcut: 'F', category: 'Workspace', keywords: 'fit zoom center overview all', action: fitAllBlocks },
    { id: 'ws-search', label: 'Spatial Search (Current Board)', shortcut: '⌘F', category: 'Workspace', keywords: 'search find filter spatial', action: () => store().setSearchOpen(true) },
    { id: 'ws-singularity', label: 'Singularity Search (All Boards)', category: 'Workspace', keywords: 'singularity global search across boards', action: () => store().setSingularityOpen(true) },
    { id: 'ws-constellation', label: 'Open Constellation View', category: 'Workspace', keywords: 'constellation universe star map 3d', action: () => store().setConstellationOpen(true) },
    { id: 'ws-flow', label: 'Toggle Flow Mode', category: 'Workspace', keywords: 'flow focus calm zen ambient mode', action: () => useFlowStore.getState().toggle() },
    { id: 'ws-skillset', label: 'Open Skill Set Rules', category: 'Workspace', keywords: 'skillset rules ai prompt persona', action: () => store().setSkillSetPanelOpen(true) },
    { id: 'ws-plugins', label: 'Open Plugins Panel', category: 'Workspace', keywords: 'plugins extensions integrations', action: () => store().setPluginsPanelOpen(true) },
    { id: 'ws-messages', label: 'Open Messages', category: 'Workspace', keywords: 'messages chat dm inbox', action: () => useChatStore.getState().openPanel() },
    { id: 'ws-undo', label: 'Undo', shortcut: '⌘Z', category: 'Workspace', keywords: 'undo revert history', action: () => store().undo() },
    { id: 'ws-redo', label: 'Redo', shortcut: '⇧⌘Z', category: 'Workspace', keywords: 'redo forward history', action: () => store().redo() },
    { id: 'ws-zoom-100', label: 'Reset Zoom to 100%', category: 'Workspace', keywords: 'reset zoom 100 default', action: () => zoomCentered(1) },
    { id: 'ws-zoom-in', label: 'Zoom In', category: 'Workspace', keywords: 'zoom in magnify closer', action: () => zoomCentered(store().camera.zoom * 1.25) },
    { id: 'ws-zoom-out', label: 'Zoom Out', category: 'Workspace', keywords: 'zoom out overview farther', action: () => zoomCentered(store().camera.zoom * 0.8) },
  ];
}

function buildThemeCommands(): PaletteCommand[] {
  return CANVAS_PRESETS.map((preset) => ({
    id: `theme-${preset.id}`,
    label: `Theme: ${preset.name}`,
    subtitle: preset.dark ? 'Dark canvas palette' : 'Light paper palette',
    category: 'Themes',
    keywords: `theme color dark light paper background ${preset.name.toLowerCase()}`,
    swatch: preset.swatch,
    action: () => useCanvasStore.getState().setCanvasBackground(preset),
  }));
}

function buildBlockCommands(objects: CanvasObjectData[]): PaletteCommand[] {
  return objects
    .filter((o) => !o.style?.isMinimized && (o.content?.trim() || o.style?.knowledgeQuery))
    .slice(0, 60)
    .map((obj) => {
      const rawTitle =
        (obj.style?.isKnowledgeCard
          ? String(obj.style?.knowledgeQuery || 'Knowledge card')
          : obj.content || ''
        )
          .replace(/\s+/g, ' ')
          .trim();
      const label = rawTitle.slice(0, 56) || `Untitled ${obj.type}`;
      return {
        id: `block-${obj.id}`,
        label,
        subtitle: `Jump to ${obj.type} block`,
        category: 'Blocks',
        keywords: `block jump find ${obj.type} ${rawTitle.toLowerCase()}`,
        badge: obj.type,
        action: () => {
          const zoom = 1;
          const x = window.innerWidth / 2 - (obj.x + obj.width / 2) * zoom;
          const y = window.innerHeight / 2 - (obj.y + obj.height / 2) * zoom;
          useCanvasStore.getState().animateCamera({ x, y, zoom }, 540);
          useCanvasStore.getState().setSelectedId(obj.id);
          window.setTimeout(() => {
            const el = document.querySelector(`[data-object-id="${obj.id}"]`);
            if (el) {
              el.classList.add('result-pulse');
              window.setTimeout(() => el.classList.remove('result-pulse'), 4000);
            }
          }, 560);
        },
      };
    });
}

function buildBoardCommands(
  boards: CanvasState[],
  activeCanvasId: string,
  navigate: (href: string) => void
): PaletteCommand[] {
  return boards
    .filter((b) => !b.deleted && !b.archived && b.id !== activeCanvasId)
    .slice(0, 24)
    .map((board) => ({
      id: `board-${board.id}`,
      label: board.title?.trim() || (board.id === 'root' ? 'Main Canvas' : 'Untitled Board'),
      subtitle: 'Switch canvas board',
      category: 'Boards',
      keywords: `board canvas switch space ${(board.title || '').toLowerCase()}`,
      badge: 'Board',
      action: () => navigate(board.id === 'root' ? '/canvas' : `/canvas?id=${encodeURIComponent(board.id)}`),
    }));
}

export function buildAllPaletteCommands(
  objects: CanvasObjectData[],
  selectedCount: number,
  boards: CanvasState[],
  activeCanvasId: string,
  navigate: (href: string) => void
): PaletteCommand[] {
  return [
    ...buildSelectionCommands(selectedCount),
    ...buildKnowledgeCommands(),
    ...buildCreateCommands(),
    ...buildToolAndWorkspaceCommands(),
    ...buildThemeCommands(),
    ...buildBlockCommands(objects),
    ...buildBoardCommands(boards, activeCanvasId, navigate),
  ];
}
