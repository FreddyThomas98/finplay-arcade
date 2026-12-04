'use strict';

// Exact classroom teaching order (1 to 11) with clean, simple display names
// and plain-English concept summaries for the Admin Command Center.
const GAMES = [
  {
    slug: 'finance-scramble',
    title: 'Word Scramble',
    shortTitle: 'Scramble',
    icon: '🪵',
    accent: '#d97706',
    accent2: '#b45309',
    category: 'Vocabulary',
    description: 'Unscramble 12 everyday finance and business words using wooden letter tiles.',
    concept: 'Builds fast recall of 30 core finance & business terms (Cash, Profit, Equity, Revenue, Capital, Margin, Budget) across 3 progressive rounds.',
    rules: '3 rounds · 12 words · +100 + speed bonus · 1 attempt',
    url: '/games/finance-scramble.html'
  },
  {
    slug: 'quadrant-archery',
    title: 'Business Archery',
    shortTitle: 'Archery',
    icon: '🏹',
    accent: '#10b981',
    accent2: '#059669',
    category: 'Business Models',
    description: 'Aim and shoot arrows at the right Business Model or Margin–Velocity quadrant.',
    concept: 'Covers the 4 Business Models (Trading, Manufacturing, Services, E-Commerce) and maps 12 famous brands (Apple, Rolex, Walmart, Nokia) on the Margin × Velocity Matrix.',
    rules: '2 stages · 12 shots · +150 bullseye · 1 attempt',
    url: '/games/quadrant-archery.html'
  },
  {
    slug: 'finance-wordsearch',
    title: 'Word Search',
    shortTitle: 'Word Search',
    icon: '🔍',
    accent: '#4f46e5',
    accent2: '#6366f1',
    category: 'Final Accounts',
    description: 'Find 10 hidden finance words across a clean 12×12 grid in any direction.',
    concept: 'Reinforces 28 key terms across the Trading Account (Sales, Wages, Stock), Profit & Loss Account (Rent, Salary, Tax), and Balance Sheet (Asset, Equity, Reserve).',
    rules: '10 hidden words · 12×12 grid · +100/word · 1 attempt',
    url: '/games/finance-wordsearch.html'
  },
  {
    slug: 'accounting-crossword',
    title: 'Crossword',
    shortTitle: 'Crossword',
    icon: '🧩',
    accent: '#8b5cf6',
    accent2: '#7c3aed',
    category: 'Business Lifecycle',
    description: 'Solve 8 interlocking business & accounting clues on a newspaper-style grid.',
    concept: 'Connects business creation & growth terms (Idea, Brand, Investment, Procurement, Inventory, Profit, Wealth) with economic cycle stages (Startup, Expansion, Recession, Recovery).',
    rules: '8 interlocking clues · Instant letter check · 1 attempt',
    url: '/games/accounting-crossword.html'
  },
  {
    slug: 'flappy-finance',
    title: 'Flappy Finance',
    shortTitle: 'Flappy',
    icon: '🐤',
    accent: '#0284c7',
    accent2: '#0ea5e9',
    category: 'Final Accounts',
    description: 'Flap through the correct accounting gate across 15 fast-paced questions.',
    concept: 'Drills where 28 everyday accounts belong: Final Accounts (Trading A/c, P&L A/c, Balance Sheet), Books of Original Entry, and Asset vs. Liability classification.',
    rules: '15 gates · +100/gate · Streak bonus · 1 attempt',
    url: '/games/flappy-finance.html'
  },
  {
    slug: 'finance-hangman',
    title: 'Hangman',
    shortTitle: 'Hangman',
    icon: '🔤',
    accent: '#16a34a',
    accent2: '#15803d',
    category: 'Accounting Terms',
    description: 'Guess accounting terms letter by letter across 5 levels to cut the rope and escape!',
    concept: 'Tests 20 balanced medium-level accounting concepts (Revenue, Invoice, Creditors, Debtors, Cash Flow, Overhead, Depreciation, Liquidity, Break Even, Working Capital).',
    rules: '5 levels · +100/word · +50 clean bonus · 1 attempt',
    url: '/games/finance-hangman.html'
  },
  {
    slug: 'finance-blaster',
    title: 'Finance Blaster',
    shortTitle: 'Blaster',
    icon: '🎯',
    accent: '#e11d48',
    accent2: '#f43f5e',
    category: 'Account Types',
    description: 'Aim your laser crosshair and blast the matching account category orb before time runs out.',
    concept: 'Trains quick classification of 35 real business items into the 6 core accounting buckets: Asset, Liability, Income, Expense, Capital, and Drawings.',
    rules: '15 targets · 3 speed levels · +100/hit · 1 attempt',
    url: '/games/finance-blaster.html'
  },
  {
    slug: 'cash-collector',
    title: 'Cash Collector',
    shortTitle: 'Collector',
    icon: '🪙',
    accent: '#059669',
    accent2: '#10b981',
    category: 'Classification',
    description: 'Run, jump, and collect only the matching accounting coins across 4 sunny stages.',
    concept: 'Separates Assets, Income, Liabilities, and Expenses across 4 dedicated stages (40 total items) while training students to ignore financial distractors.',
    rules: '4 stages · +100 right coin · Avoid distractors · 1 attempt',
    url: '/games/cash-collector.html'
  },
  {
    slug: 'debit-drift',
    title: 'Debit Drift',
    shortTitle: 'Drift',
    icon: '🏎️',
    accent: '#ea580c',
    accent2: '#f97316',
    category: 'Debit & Credit',
    description: 'Steer into the DEBIT or CREDIT highway lane across 25 gates while dodging bumps.',
    concept: 'Reinforces the core Debit vs. Credit nature of 25 common ledger accounts (Assets, Expenses & Drawings = Debit; Liabilities, Capital & Income = Credit).',
    rules: '25 gates · +100/gate · Turbo streaks · 1 attempt',
    url: '/games/debit-drift.html'
  },
  {
    slug: 'ledger-factory',
    title: 'Ledger Factory',
    shortTitle: 'Factory',
    icon: '🏭',
    accent: '#ca8a04',
    accent2: '#eab308',
    category: 'Ledger Sorting',
    description: 'Grab crates off the moving warehouse belt and drop them into the right ledger chute.',
    concept: 'Hands-on sorting of 32 real accounts and transactions into the 4 core financial statement categories: Assets, Liabilities, Income, and Expenses.',
    rules: '28 crates · 4 steel chutes · +100/drop · 1 attempt',
    url: '/games/ledger-factory.html'
  },
  {
    slug: 'boardroom-blitz',
    title: 'Hoops',
    shortTitle: 'Hoops',
    icon: '🏀',
    accent: '#dc2626',
    accent2: '#ea580c',
    category: 'Finance Decisions',
    description: 'Line up on the 3-point arc and sink shots into the right Finance or Impact hoop.',
    concept: 'Contrasts Accounting vs. Finance roles (Stage 1) and shows how 7 department decisions — discounts, ads, hiring, capacity, bulk buying, efficiency & automation — impact profit & cash.',
    rules: '2 stages · 13 shots · +125 swish · 1 attempt',
    url: '/games/boardroom-hoops.html'
  }
];

const GAME_MAP = Object.fromEntries(GAMES.map(g => [g.slug, g]));
const GAME_SLUGS = GAMES.map(g => g.slug);

const AVATARS = ['🦊', '🚀', '🦁', '🐼', '⚡', '👾', '🦄', '🐯', '🐙', '🦅', '🐸', '🤖'];

module.exports = { GAMES, GAME_MAP, GAME_SLUGS, AVATARS };
