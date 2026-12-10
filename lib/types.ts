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
export interface DiagramNode { id: string; label: Bi; service?: string; x: number; y: number; kind?: string; note?: Bi }
export interface DiagramStep { nodes: string[]; text: Bi }
export interface Diagram { title: Bi; nodes: DiagramNode[]; edges: { from: string; to: string; label?: Bi; dashed?: boolean }[]; caption?: Bi; source?: string; steps?: DiagramStep[]; groups?: DiagramGroup[] }
export interface DiagramGroup { label: Bi; x: number; y: number; w: number; h: number; dashed?: boolean; tone?: string }
export interface WalkStep { title: Bi; see: Bi; why?: Bi; code?: string }
export interface Walkthrough { title: Bi; source: string; goal: Bi; steps: WalkStep[]; takeaways?: Bi[] }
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
  walkthroughs?: Walkthrough[];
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

// Narrated video lessons (content/video/<id>.json), rendered to MP4 by scripts/build_video.py.
export interface VideoLine { en: string; zh: string; step?: number }
export interface VideoScene { id: string; kind: 'title' | 'bullets' | 'callout' | 'table' | 'code' | 'map' | 'quiz' | 'flow'; title: Bi; visual: Record<string, unknown>; lines: VideoLine[] }
export interface VideoLesson { id: string; title: Bi; minutes: number; scenes: VideoScene[] }
export interface VideoMedia { youtube?: { en?: string; zh?: string; both?: string }; chapters?: { en?: { seconds: number; chapters: [number, string][] }; zh?: { seconds: number; chapters: [number, string][] }; video?: { seconds: number; chapters: [number, string][] } } }

// Hands-on labs track (content/labs/<id>.json, rendered at /labs). Schema documented in docs/LABS.md.
// Code is either one string (no comments to translate) or a Bi pair with the same code and translated comments.
export type Code = string | Bi;
export type CodeLang = 'python' | 'sql' | 'bash' | 'yaml' | 'toml' | 'json' | 'text';
export interface LabLink { kind: '101' | 'exam' | 'lab' | 'service'; id: string; anchor?: string; why: Bi }
export interface LabStep { id: string; title: Bi; explain: Bi; code?: Code; lang?: CodeLang; output?: Code; why?: Bi; pitfall?: Bi; links?: LabLink[] }
export interface LabPart { id: string; title: Bi; intro: Bi; steps: LabStep[] }
export interface LabExercise { id: string; level: 1 | 2 | 3; title: Bi; task: Bi; hints: Bi[]; solution: Code; lang?: CodeLang; explain: Bi }
export interface LabConcept { id: string; heading: Bi; body: Bi }
export interface Lab {
  id: string; course: { id: string; title: Bi; notebooks: string[] };
  title: Bi; summary: Bi; minutes: number; level: 1 | 2 | 3;
  objectives: Bi[]; setup: Bi;
  concepts: LabConcept[]; parts: LabPart[]; exercises: LabExercise[];
  diagram: Diagram; keyPoints: Bi[]; traps: Bi[];
  checks: Check[]; flashcards: Flashcard[];
  links: LabLink[]; services: string[]; sources: Source[];
  academy?: string[]; // Academy lesson keys from content/academy-links.json (e.g. "5857:L1")
}
export interface LabMeta { id: string; course: Lab['course']; title: Bi; summary: Bi; minutes: number; level: 1 | 2 | 3; steps: number; exercises: number; links: LabLink[]; services: string[] }
