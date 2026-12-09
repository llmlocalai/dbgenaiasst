// Content types. Schema documented in docs/CONTENT-SPEC.md.
export interface Bi { en: string; zh: string }
export type DomainId = 'D1' | 'D2' | 'D3' | 'D4' | 'D5' | 'D6';
export interface Source { title: string; url: string }

export interface Skill { id: string; text: Bi }
export interface Task { id: string; title: Bi; skills: Skill[] }
export interface Domain { id: DomainId; weight: number; title: Bi; tasks: Task[] }
export interface Blueprint {
  source: { en: string; zh: string; retrieved: string };
  exam: { code: string; questions: number; scored: number; unscored: number; minutes: number; passScaled: number; scaleMin: number; scaleMax: number; formats: string[]; costUsd: number; notes: Bi };
  domains: Domain[];
}

export interface Section { id: string; skills: string[]; heading: Bi; body: Bi; supplementary?: boolean; course?: string }
export interface Comparison { title: Bi; columns: Bi[]; rows: { cells: Bi[] }[] }
export interface DiagramNode { id: string; label: Bi; service?: string; x: number; y: number; kind?: string }
export interface Diagram { title: Bi; nodes: DiagramNode[]; edges: { from: string; to: string; label?: Bi }[] }
export interface Flashcard { id: string; skill?: string; front: Bi; back: Bi }
export interface Check { q: Bi; options: Bi[]; answer: number; why: Bi }
export interface PodLine { speaker: 'A' | 'B'; en: string; zh: string }
export interface Lesson {
  id: string; domain: DomainId; title: Bi; summary: Bi; objectives: Bi[];
  sections: Section[]; keyPoints: Bi[]; comparisons: Comparison[]; traps: Bi[];
  diagram: Diagram; scenario: { title: Bi; context: Bi; walkthrough: Bi[] };
  flashcards: Flashcard[]; checks: Check[]; match: { term: Bi; def: Bi }[];
  podcast: PodLine[]; services: string[]; sources: Source[];
  courseMaps?: Diagram[];
}

export interface Option { text: Bi; correct: boolean; why: Bi }
export interface Question {
  id: string; domain: DomainId; task: string; skills: string[];
  difficulty: 1 | 2 | 3; kind: 'design' | 'action' | 'diagnostic';
  type: 'single' | 'multiple'; pick: number;
  stem: Bi; options: Option[]; explanation: Bi; knowledge: Bi[];
  services: string[]; sources: Source[];
}

export interface Service {
  id: string; name: string; zh: string; category: string; summary: Bi;
  capabilities: Bi[]; limits: Bi[]; useWhen: Bi; notWhen: Bi; examAngles: Bi[];
  related: string[]; tasks: string[]; docs: string;
}
export interface Term { id: string; term: Bi; def: Bi; services: string[]; tasks: string[] }

// Light lesson descriptor for lists and maps (no bodies).
export interface LessonMeta { id: string; domain: DomainId; title: Bi; summary: Bi; sections: number; cards: number; podcast: number; services: string[] }
