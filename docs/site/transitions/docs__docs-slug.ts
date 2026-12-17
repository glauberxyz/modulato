import { transition } from 'modulato'
import { chapterSwap } from '../lib/chapterSwap'

// /docs ↔ /docs/:slug — the first chapter and any other.
export default transition({ symmetric: true, run: chapterSwap })
