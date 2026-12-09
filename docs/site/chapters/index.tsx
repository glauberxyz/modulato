import type { ComponentType } from 'react'
import { Introduction, QuickStart, ProjectLayout } from './start'
import { Pages, Shell, Content, ServerActions, Head } from './build'
import { Intros, Transitions, SharedElements, MotionTokens, Easing } from './motion'
import { Tweak, Typography, Colors } from './design'
import { Shaders, Planes, Cli, Agents, Deploy } from './ship'

/** Chapter bodies by slug. Titles and order live in lib/chapters.ts. */
export const CONTENT: Record<string, ComponentType> = {
  introduction: Introduction,
  'quick-start': QuickStart,
  'project-layout': ProjectLayout,
  pages: Pages,
  shell: Shell,
  content: Content,
  'server-actions': ServerActions,
  head: Head,
  intros: Intros,
  transitions: Transitions,
  'shared-elements': SharedElements,
  'motion-tokens': MotionTokens,
  easing: Easing,
  tweak: Tweak,
  typography: Typography,
  colors: Colors,
  shaders: Shaders,
  planes: Planes,
  cli: Cli,
  agents: Agents,
  deploy: Deploy,
}
