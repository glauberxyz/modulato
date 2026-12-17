import { transition } from 'modulato'
import { chapterSwap } from '../lib/chapterSwap'

// /docs/:slug → /docs/:slug — every chapter-to-chapter move.
export default transition({ run: chapterSwap })
