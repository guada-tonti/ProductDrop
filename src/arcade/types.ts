import type { Control, GameConfig } from "./config";
export interface HUD {
  score: number;
  time: number;
  combo: number;
  message: string;
  progress?: number;
  extra?: Record<string, unknown>;
}
export interface Result {
  score: number;
  completed: boolean;
  message: string;
}
export interface Bridge {
  config: GameConfig;
  muted: boolean;
  hud: (state: HUD) => void;
  finish: (result: Result) => void;
  ready: () => void;
  error: (message: string) => void;
  press?: (control: Control, down: boolean) => void;
  action?: (name: string) => void;
}
