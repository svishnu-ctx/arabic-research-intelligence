import { StoredProject } from '@/lib/server/storage';

const CACHE_KEY = 'alwaha_projects_cache_v1';
const ACTIVE_ID_KEY = 'alwaha_active_project_id';

export function getCachedProjects(): StoredProject[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function upsertCachedProject(project: StoredProject): void {
  if (typeof window === 'undefined' || !project?.id) return;
  try {
    const list = getCachedProjects();
    const idx = list.findIndex((p) => p.id === project.id);
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...project };
    } else {
      list.unshift(project);
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(list.slice(0, 20)));
    localStorage.setItem(ACTIVE_ID_KEY, project.id);
  } catch {
    // Ignore storage quota errors
  }
}

export function patchCachedProject(projectId: string, patch: Partial<StoredProject>): StoredProject | null {
  if (typeof window === 'undefined' || !projectId) return null;
  try {
    const list = getCachedProjects();
    const idx = list.findIndex((p) => p.id === projectId);
    if (idx >= 0) {
      const updated = { ...list[idx], ...patch, updatedAt: new Date().toISOString() };
      list[idx] = updated;
      localStorage.setItem(CACHE_KEY, JSON.stringify(list));
      return updated;
    }
    return null;
  } catch {
    return null;
  }
}

export function removeCachedProject(projectId: string): void {
  if (typeof window === 'undefined' || !projectId) return;
  try {
    const list = getCachedProjects().filter((p) => p.id !== projectId);
    localStorage.setItem(CACHE_KEY, JSON.stringify(list));
    if (localStorage.getItem(ACTIVE_ID_KEY) === projectId) {
      if (list.length > 0) {
        localStorage.setItem(ACTIVE_ID_KEY, list[0].id);
      } else {
        localStorage.removeItem(ACTIVE_ID_KEY);
      }
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearProjectCache(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(CACHE_KEY);
    localStorage.removeItem(ACTIVE_ID_KEY);
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('alwaha_agent_') || k.startsWith('agent_'))) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      localStorage.removeItem(k);
    }
  } catch {
    // Ignore storage errors
  }
}

export function mergeWithCachedProjects(serverProjects: StoredProject[]): StoredProject[] {
  const cached = getCachedProjects();
  if (cached.length === 0) return serverProjects;

  const map = new Map<string, StoredProject>();
  for (const p of serverProjects) {
    map.set(p.id, p);
  }
  for (const c of cached) {
    const existing = map.get(c.id);
    if (!existing) {
      map.set(c.id, c);
    } else {
      // Prefer whichever has richer saved sections or newer updatedAt
      const cTime = new Date(c.updatedAt || 0).getTime();
      const eTime = new Date(existing.updatedAt || 0).getTime();
      map.set(c.id, cTime >= eTime ? { ...existing, ...c } : { ...c, ...existing });
    }
  }
  return Array.from(map.values());
}
