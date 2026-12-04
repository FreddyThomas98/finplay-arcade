'use strict';

// Complete Instructor Answer Key for all 11 FinPlay Arcade games in exact 1–11 order.
// Strictly admin-only (served via GET /api/admin/answer-key behind requireAdmin).

const ANSWER_KEY = [
  {
    order: 1,
    slug: 'finance-scramble',
    title: 'Word Scramble',
    icon: '🪵',
    summary: '30-word pool across 3 rounds (4 random words/round = 12 words/game). Scoring: +100 + time bonus, −25 Clue, −35 Skip/Timeout.',
    sections: [
      {
        heading: 'Round 1 — Core Finance Basics (10 Words)',
        columns: ['Word', 'Letters', 'Definition / Meaning'],
        rows: [
          ['CASH', '4', 'Ready liquid money kept on hand or in the bank for daily payments.'],
          ['BANK', '4', 'Financial institution that safeguards deposits and provides business loans.'],
          ['LOAN', '4', 'Borrowed money that must be repaid over time, usually with interest.'],
          ['COST', '4', 'Amount spent to buy, produce, or operate a business activity.'],
          ['DEBT', '4', 'Money owed to lenders or creditors that creates a repayment obligation.'],
          ['FUND', '4', 'Dedicated pool of money set aside for operations, investment, or growth.'],
          ['LOSS', '4', 'Negative result when total expenses exceed total income.'],
          ['RENT', '4', 'Recurring payment made for using commercial premises or equipment.'],
          ['RISK', '4', 'Uncertainty of financial loss or lower-than-expected returns.'],
          ['GAIN', '4', 'Positive increase in financial value or earnings from a transaction.']
        ]
      },
      {
        heading: 'Round 2 — Business & Financial Terms (10 Words)',
        columns: ['Word', 'Letters', 'Definition / Meaning'],
        rows: [
          ['PROFIT', '6', 'Earnings remaining after all costs and expenses are deducted from revenue.'],
          ['WEALTH', '6', 'Long-term accumulated financial value created through sustainable growth.'],
          ['GROWTH', '6', 'Steady year-on-year expansion in revenue, earnings, and business value.'],
          ['MARKET', '6', 'Arena where buyers, sellers, and investors trade goods or company shares.'],
          ['INVEST', '6', 'Commit capital today expecting productive future returns.'],
          ['STOCK', '5', 'Ownership shares of a company or inventory held for sale.'],
          ['ASSET', '5', 'Valuable resource owned or controlled by a business.'],
          ['SALES', '5', 'Total value of goods or services sold to customers.'],
          ['INCOME', '6', 'Money earned from core business operations, fees, or investments.'],
          ['MARGIN', '6', 'Share of profit retained from every unit of sales revenue.']
        ]
      },
      {
        heading: 'Round 3 — Strategy & Growth Terms (10 Words)',
        columns: ['Word', 'Letters', 'Definition / Meaning'],
        rows: [
          ['REVENUE', '7', 'Top-line business earnings generated from sales before deducting costs.'],
          ['FINANCE', '7', 'Managing capital, investments, risk, and decisions to build value.'],
          ['CAPITAL', '7', 'Funds and resources invested to launch, run, and grow a business.'],
          ['BUDGET', '6', 'Structured financial plan forecasting expected income and expenses.'],
          ['EQUITY', '6', 'Owner’s net claim on business assets after deducting liabilities.'],
          ['ANNUAL', '6', 'Yearly reporting cycle used to compare full-year financial results.'],
          ['REPORT', '6', 'Formal financial statement presenting revenue, profit, and performance.'],
          ['BUSINESS', '8', 'Commercial enterprise combining resources and trade to generate wealth.'],
          ['INVESTMENT', '10', 'Deploying funds into productive assets to compound future wealth.'],
          ['MANAGEMENT', '10', 'Leadership guiding financial strategy, operations, and resource allocation.']
        ]
      }
    ]
  },
  {
    order: 2,
    slug: 'quadrant-archery',
    title: 'Business Archery',
    icon: '🏹',
    summary: '24-item pool across 2 stages (6 balanced random picks per stage = 12 shots). Scoring: +100 Hit, +150 Bullseye, +25 Sniper, −40 Wrong, −30 Timeout.',
    sections: [
      {
        heading: 'Stage 1 — 4 Business Models (12 Questions)',
        columns: ['Question Prompt', 'Correct Target', 'Key Explanation'],
        rows: [
          ['Buys finished goods in bulk and resells them at a markup.', 'Trading', 'Trading businesses buy finished goods and resell them at a markup — zero production.'],
          ['Converts raw steel, glass, and rubber into brand-new vehicles.', 'Manufacturing', 'Manufacturing converts raw materials into finished products using labour & machinery.'],
          ['Charges fees for expert medical care with no physical goods.', 'Services', 'Service businesses earn revenue by delivering specialised skills, knowledge, or care.'],
          ['Customers browse, pay, and order purely via website or app.', 'E-Commerce', 'E-Commerce conducts buying and selling through websites, apps, and digital platforms.'],
          ['Earns profit solely by reselling ready-made items without altering them.', 'Trading', 'Earning a margin by buying ready-made goods and reselling them is the Trading model.'],
          ['Processes raw flour and sugar into finished packaged snacks.', 'Manufacturing', 'Turning raw ingredients into finished packaged goods through production is Manufacturing.'],
          ['Earns fees by advising clients on audits, tax, and law.', 'Services', 'Advisory, auditing, legal, and consulting work monetises expertise — the Services model.'],
          ['Runs with zero physical outlets — all orders happen online.', 'E-Commerce', 'Selling purely over digital platforms without brick-and-mortar shops is E-Commerce.'],
          ['Purchases completed products from makers and distributes them to buyers.', 'Trading', 'Distributing finished goods without altering or producing them defines Trading.'],
          ['Spins, weaves, and stitches raw cotton into finished garments.', 'Manufacturing', 'Transforming raw materials step-by-step into physical finished goods is Manufacturing.'],
          ['Charges clients for corporate training and technical software support.', 'Services', 'Training, IT support, and professional skills sold for fees belong to the Services model.'],
          ['Buyers compare items and complete payments solely over the internet.', 'E-Commerce', 'End-to-end internet browsing, digital payment, and delivery defines E-Commerce.']
        ]
      },
      {
        heading: 'Stage 2 — Margin × Velocity: Famous Brands (12 Brands)',
        columns: ['Brand Prompt', 'Correct Quadrant', 'Key Explanation'],
        rows: [
          ['Apple', 'High Margin – High Velocity', 'Premium pricing on iPhones & Services combined with massive global sales volume.'],
          ['Netflix', 'High Margin – High Velocity', 'High digital subscription margins scaled across hundreds of millions of members.'],
          ['Microsoft', 'High Margin – High Velocity', 'High-margin software & cloud subscriptions adopted worldwide at huge speed.'],
          ['Rolex', 'High Margin – Low Velocity', 'Huge profit per luxury watch sold in limited quantities to exclusive buyers.'],
          ['Ferrari', 'High Margin – Low Velocity', 'Massive profit on each supercar with tightly capped annual production.'],
          ['Louis Vuitton', 'High Margin – Low Velocity', 'Luxury pricing with high margins per item and selective volume.'],
          ['Walmart', 'Low Margin – High Velocity', 'Razor-thin profit per item multiplied by massive everyday supermarket volume.'],
          ['McDonald’s', 'Low Margin – High Velocity', 'Affordable low-margin meals sold to millions of customers every day.'],
          ['IKEA', 'Low Margin – High Velocity', 'Low-cost flat-pack furniture powered by huge global sales volume.'],
          ['Nokia (Keypad Phones)', 'Low Margin – Low Velocity', 'Very low selling price with slow demand in the smartphone era.'],
          ['Sony (DVD Players)', 'Low Margin – Low Velocity', 'Thin hardware margins and very slow sales due to streaming.'],
          ['Philips (FM Radios)', 'Low Margin – Low Velocity', 'Low unit profit combined with slow, declining buyer demand.']
        ]
      }
    ]
  },
  {
    order: 3,
    slug: 'finance-wordsearch',
    title: 'Word Search',
    icon: '🔍',
    summary: '28-word pool (10 balanced random words per 12×12 grid: 3 Trading + 4 P&L + 3 Balance Sheet). Scoring: +100/word, +25 fast combo, −25 Hint, −10 Wrong Drag.',
    sections: [
      {
        heading: 'Trading Account Terms (8 Words)',
        columns: ['Hidden Word', 'Account', 'Explanation'],
        rows: [
          ['SALES', 'Trading A/c', 'Top-line revenue earned from selling goods to customers.'],
          ['STOCK', 'Trading A/c & B/S', 'Unsold goods kept in inventory.'],
          ['GOODS', 'Trading A/c', 'Merchandise bought or produced to sell for profit.'],
          ['WAGES', 'Trading A/c', 'Direct pay earned by factory or shop-floor workers.'],
          ['GROSS', 'Trading A/c', 'Gross Profit = Sales minus direct Cost of Goods Sold.'],
          ['COSTS', 'Trading A/c', 'Direct costs incurred to buy or make goods sold.'],
          ['TRADE', 'Trading A/c', 'Buying and selling goods to earn Gross Profit.'],
          ['BUYING', 'Trading A/c', 'Purchasing merchandise or raw material for resale.']
        ]
      },
      {
        heading: 'Profit & Loss Account Terms (10 Words)',
        columns: ['Hidden Word', 'Account', 'Explanation'],
        rows: [
          ['PROFIT', 'P&L Account', 'Money left over when revenue exceeds all expenses.'],
          ['LOSS', 'P&L Account', 'Result when total expenses are greater than income.'],
          ['RENT', 'P&L Account', 'Indirect operating expense for shop or office space.'],
          ['SALARY', 'P&L Account', 'Regular pay for office staff and management.'],
          ['TAX', 'P&L Account', 'Government tax deducted from PBT to get PAT.'],
          ['INCOME', 'P&L Account', 'Total earnings from sales, commission, or fees.'],
          ['MARGIN', 'P&L Account', 'Share of profit earned on every unit of sales.'],
          ['EXPENSE', 'P&L Account', 'Day-to-day indirect cost of running the business.'],
          ['REVENUE', 'P&L Account', 'Top-line earnings generated from core operations.'],
          ['BILLS', 'P&L Account', 'Utility and service bills paid during operations.']
        ]
      },
      {
        heading: 'Balance Sheet Terms (10 Words)',
        columns: ['Hidden Word', 'Statement', 'Explanation'],
        rows: [
          ['ASSET', 'Balance Sheet', 'Valuable resource owned by the business (Fixed or Current).'],
          ['CASH', 'Balance Sheet', 'Most liquid Current Asset available immediately.'],
          ['LOAN', 'Balance Sheet', 'Borrowed liability (Long-Term or Short-Term).'],
          ['DEBT', 'Balance Sheet', 'External funds borrowed that must be repaid.'],
          ['EQUITY', 'Balance Sheet', 'Owner’s net share (Assets minus Liabilities).'],
          ['CAPITAL', 'Balance Sheet', 'Share Capital invested by owners into the business.'],
          ['DEBTOR', 'Balance Sheet', 'Customer who owes money for credit sales (Current Asset).'],
          ['RESERVE', 'Balance Sheet', 'Reserves & Surplus retained from past profits.'],
          ['FIXED', 'Balance Sheet', 'Fixed Assets like land, buildings, and machinery.'],
          ['BANK', 'Balance Sheet', 'Liquid business funds held in bank accounts.']
        ]
      }
    ]
  },
  {
    order: 4,
    slug: 'accounting-crossword',
    title: 'Crossword',
    icon: '🧩',
    summary: '13-question pool (8 random interlocking words generated per game). Scoring: +120/word, +25 clean bonus, −20 hint, −10 wrong letter.',
    sections: [
      {
        heading: 'All Crossword Clues & Answers (13 Terms)',
        columns: ['Clue / Question', 'Answer'],
        rows: [
          ['What is the initial concept that identifies a market need and a business opportunity?', 'IDEA'],
          ['What unique identity, name, and image distinguishes a business and shapes customer experience?', 'BRAND'],
          ['What is the act of arranging required capital and committing funds to generate future returns?', 'INVESTMENT'],
          ['What business function focuses on sourcing quality products from reliable suppliers?', 'PROCUREMENT'],
          ['What term describes the stock of goods maintained at optimal levels ready for customers?', 'INVENTORY'],
          ['What activity brings in business by attracting customers through assortment, service, and marketing?', 'SALES'],
          ['What sustainable financial gain remains after costs are deducted from business earnings?', 'PROFIT'],
          ['What long-term financial value is built by growing a business and creating future opportunities?', 'WEALTH'],
          ['What is the earliest launch stage of a newly founded business?', 'STARTUP'],
          ['Which business stage involves scaling operations into new markets, branches, or products?', 'EXPANSION'],
          ['Which phase of the business cycle marks an economic slowdown right after a peak?', 'RECESSION'],
          ['Which phase of the business cycle describes business activity rebounding upward after a trough?', 'RECOVERY'],
          ['What is the total top-line income a company earns from operations before deducting expenses?', 'REVENUE']
        ]
      }
    ]
  },
  {
    order: 5,
    slug: 'flappy-finance',
    title: 'Flappy Finance',
    icon: '🐤',
    summary: '28-question pool (15 random gates per flight). Scoring: +100 right gate, +25/+50 streak, −40 wrong gate, −30 missed gate or obstacle.',
    sections: [
      {
        heading: 'All Flight Gates & Correct Answers (28 Items)',
        columns: ['Item / Prompt', 'Topic', 'Correct Gate'],
        rows: [
          ['Opening Stock', 'Final Accounts', 'Trading Account'],
          ['Purchases', 'Final Accounts', 'Trading Account'],
          ['Sales Revenue', 'Final Accounts', 'Trading Account'],
          ['Carriage Inwards', 'Final Accounts', 'Trading Account'],
          ['Direct Wages', 'Final Accounts', 'Trading Account'],
          ['Factory Power', 'Final Accounts', 'Trading Account'],
          ['Office Rent', 'Final Accounts', 'Profit & Loss A/c'],
          ['Office Salaries', 'Final Accounts', 'Profit & Loss A/c'],
          ['Advertisement', 'Final Accounts', 'Profit & Loss A/c'],
          ['Commission Received', 'Final Accounts', 'Profit & Loss A/c'],
          ['Discount Allowed', 'Final Accounts', 'Profit & Loss A/c'],
          ['Bad Debts', 'Final Accounts', 'Profit & Loss A/c'],
          ['Cash in Hand', 'Final Accounts', 'Balance Sheet'],
          ['Machinery', 'Final Accounts', 'Balance Sheet'],
          ["Owner's Capital", 'Final Accounts', 'Balance Sheet'],
          ['Bank Overdraft', 'Final Accounts', 'Balance Sheet'],
          ['Credit Purchases', 'Books of Entry', 'Purchases Book'],
          ['Credit Sales', 'Books of Entry', 'Sales Book'],
          ['Returns Outward', 'Books of Entry', 'Purchases Returns'],
          ['Returns Inward', 'Books of Entry', 'Sales Returns'],
          ['Cash Received', 'Books of Entry', 'Cash Book'],
          ['Cash Paid', 'Books of Entry', 'Cash Book'],
          ['Trade Debtors', 'Classification', 'Current Asset'],
          ['Trade Creditors', 'Classification', 'Current Liability'],
          ['Goodwill', 'Classification', 'Intangible Asset'],
          ['Bank Loan', 'Classification', 'Liability'],
          ['Prepaid Rent', 'Classification', 'Asset'],
          ['Outstanding Wages', 'Classification', 'Liability']
        ]
      }
    ]
  },
  {
    order: 6,
    slug: 'finance-hangman',
    title: 'Hangman',
    icon: '🔤',
    summary: '20 balanced medium-level accounting terms across 5 levels (1 random term per level). Scoring: +100/word, +50 no-mistake, +25 streak, −15 wrong letter, −30 hint, −40 skip.',
    sections: [
      {
        heading: 'All 5 Levels — Balanced Medium-Level Terms (20 Words)',
        columns: ['Level & Category', 'Clue / Definition', 'Answer'],
        rows: [
          ['L1 · Income Statement', 'Total income earned by a business from selling goods or services.', 'REVENUE'],
          ['L1 · Source Documents', 'A formal bill sent to a customer requesting payment for goods or services.', 'INVOICE'],
          ['L1 · Ledger Accounts', 'The remaining amount in an account after recording debits and credits.', 'BALANCE'],
          ['L1 · Books of Account', 'The primary book where daily business transactions are first recorded.', 'JOURNAL'],
          ['L2 · Current Liabilities', 'Suppliers or businesses to whom the company owes money.', 'CREDITORS'],
          ['L2 · Current Assets', 'Customers who bought on credit and owe money to the business.', 'DEBTORS'],
          ['L2 · Current Assets', 'Unsold raw materials or finished goods held by a business for sale.', 'INVENTORY'],
          ['L2 · Owner’s Equity', 'Cash or goods taken by the business owner for personal use.', 'DRAWINGS'],
          ['L3 · Liquidity', 'The net movement of money coming into and going out of a business.', 'CASH FLOW'],
          ['L3 · Cost Control', 'Ongoing indirect business costs like rent, utilities, and office bills.', 'OVERHEAD'],
          ['L3 · Shareholders', 'A share of company profits distributed to shareholders.', 'DIVIDEND'],
          ['L3 · Sales & Purchases', 'A price reduction allowed on a sale or early payment of an invoice.', 'DISCOUNT'],
          ['L4 · Fixed Assets', 'The gradual drop in a fixed asset’s value over its useful life.', 'DEPRECIATION'],
          ['L4 · Adjustments', 'Expenses incurred but not yet paid, or income earned not yet received.', 'ACCRUALS'],
          ['L4 · Financial Health', 'How quickly a business can convert its assets into ready cash.', 'LIQUIDITY'],
          ['L4 · Profitability', 'Sales revenue minus the direct cost of goods sold.', 'GROSS PROFIT'],
          ['L5 · Cost & Volume', 'The exact sales point where total revenue equals total costs (zero profit or loss).', 'BREAK EVEN'],
          ['L5 · Bookkeeping', 'A summary list of all ledger balances checked to verify debits equal credits.', 'TRIAL BALANCE'],
          ['L5 · Cash Management', 'Current assets minus current liabilities used to run daily operations.', 'WORKING CAPITAL'],
          ['L5 · Profitability', 'The final bottom-line earnings left after deducting all expenses and tax.', 'NET PROFIT']
        ]
      }
    ]
  },
  {
    order: 7,
    slug: 'finance-blaster',
    title: 'Finance Blaster',
    icon: '🎯',
    summary: '35-item pool across 6 account categories (15 balanced random targets across 3 speed levels). Scoring: +100 Hit, +25 Fast Shot, +25/+50 Streak, −40 Wrong, −30 Timeout.',
    sections: [
      {
        heading: 'All Target Items & Correct Categories (35 Items)',
        columns: ['Accounting Item Shown', 'Correct Category'],
        rows: [
          ['Office Furniture', 'ASSET'], ['Machinery', 'ASSET'], ['Cash in Hand', 'ASSET'],
          ['Debtors', 'ASSET'], ['Building', 'ASSET'], ['Computer', 'ASSET'],
          ['Inventory', 'ASSET'], ['Bank Balance', 'ASSET'], ['Motor Vehicle', 'ASSET'],
          ['Bank Loan', 'LIABILITY'], ['Creditors', 'LIABILITY'], ['Outstanding Salary', 'LIABILITY'],
          ['Bank Overdraft', 'LIABILITY'], ['Bills Payable', 'LIABILITY'], ['Unpaid Rent', 'LIABILITY'],
          ['Cash Sales', 'INCOME'], ['Credit Sales', 'INCOME'], ['Commission Received', 'INCOME'],
          ['Interest Received', 'INCOME'], ['Rent Received', 'INCOME'], ['Discount Received', 'INCOME'],
          ['Rent Paid', 'EXPENSE'], ['Salary', 'EXPENSE'], ['Electricity Bill', 'EXPENSE'],
          ['Wages', 'EXPENSE'], ['Stationery', 'EXPENSE'], ['Advertising', 'EXPENSE'],
          ['Insurance Premium', 'EXPENSE'], ['Purchases', 'EXPENSE'],
          ['Capital Introduced', 'CAPITAL'], ['Owner Investment', 'CAPITAL'], ['Additional Capital', 'CAPITAL'],
          ['Cash Withdrawn by Owner', 'DRAWINGS'], ['Goods Taken for Personal Use', 'DRAWINGS'], ['Personal Withdrawal', 'DRAWINGS']
        ]
      }
    ]
  },
  {
    order: 8,
    slug: 'cash-collector',
    title: 'Cash Collector',
    icon: '🪙',
    summary: '4 stages (40 items total: 5 correct + 5 distractors per stage). Scoring: +100 right coin, −50 wrong coin, −40 monster/pit.',
    sections: [
      {
        heading: 'Stage 1 — Collect Only ASSETS',
        columns: ['Collect (+100)', 'Avoid Distractor (−50)'],
        rows: [
          ['Cash', 'Bank Loan'],
          ['Furniture', 'Rent'],
          ['Machinery', 'Sales Revenue'],
          ['Inventory', 'Creditors'],
          ['Building', 'Electricity Expense']
        ]
      },
      {
        heading: 'Stage 2 — Collect Only INCOME',
        columns: ['Collect (+100)', 'Avoid Distractor (−50)'],
        rows: [
          ['Sales Revenue', 'Office Furniture'],
          ['Commission Received', 'Bank Loan'],
          ['Interest Received', 'Salaries'],
          ['Service Revenue', 'Creditors'],
          ['Discount Received', 'Inventory']
        ]
      },
      {
        heading: 'Stage 3 — Collect Only LIABILITIES',
        columns: ['Collect (+100)', 'Avoid Distractor (−50)'],
        rows: [
          ['Bank Loan', 'Cash'],
          ['Creditors', 'Sales'],
          ['Outstanding Salaries', 'Furniture'],
          ['Bank Overdraft', 'Rent Expense'],
          ['Bills Payable', 'Commission Received']
        ]
      },
      {
        heading: 'Stage 4 — Collect Only EXPENSES',
        columns: ['Collect (+100)', 'Avoid Distractor (−50)'],
        rows: [
          ['Rent Expense', 'Cash'],
          ['Salaries Expense', 'Bank Loan'],
          ['Electricity Expense', 'Sales Revenue'],
          ['Insurance Expense', 'Furniture'],
          ['Advertising Expense', 'Creditors']
        ]
      }
    ]
  },
  {
    order: 9,
    slug: 'debit-drift',
    title: 'Debit Drift',
    icon: '🏎️',
    summary: '25-item pool raced across 25 highway gates. Scoring: +100 right lane, +25/+50 turbo streak, −40 wrong lane, −30 road bump.',
    sections: [
      {
        heading: 'All 25 Highway Gate Items (DEBIT vs. CREDIT)',
        columns: ['Account / Ledger Item', 'Correct Lane'],
        rows: [
          ['Cash in Hand', 'DEBIT'], ['Machinery', 'DEBIT'], ['Building', 'DEBIT'],
          ['Furniture', 'DEBIT'], ['Trade Debtors', 'DEBIT'], ['Inventory', 'DEBIT'],
          ['Office Rent', 'DEBIT'], ['Salaries Paid', 'DEBIT'], ['Direct Wages', 'DEBIT'],
          ['Advertisement', 'DEBIT'], ['Discount Allowed', 'DEBIT'], ['Purchases', 'DEBIT'],
          ['Drawings', 'DEBIT'],
          ['Sales Revenue', 'CREDIT'], ["Owner's Capital", 'CREDIT'], ['Bank Loan', 'CREDIT'],
          ['Trade Creditors', 'CREDIT'], ['Bank Overdraft', 'CREDIT'], ['Commission Received', 'CREDIT'],
          ['Interest Received', 'CREDIT'], ['Rent Received', 'CREDIT'], ['Discount Received', 'CREDIT'],
          ['Bills Payable', 'CREDIT'], ['Outstanding Wages', 'CREDIT'], ['Unearned Income', 'CREDIT']
        ]
      }
    ]
  },
  {
    order: 10,
    slug: 'ledger-factory',
    title: 'Ledger Factory',
    icon: '🏭',
    summary: '32-crate pool (28 crates sorted per shift into 4 steel chutes). Scoring: +100 right chute, +25/+50 streak, −40 wrong chute or furnace burn.',
    sections: [
      {
        heading: 'All 32 Conveyor Crate Items & Correct Chutes',
        columns: ['Crate Item / Transaction', 'Correct Chute'],
        rows: [
          ['Cash in Hand', 'ASSETS'], ['Delivery Van', 'ASSETS'], ['Office Building', 'ASSETS'],
          ['Machinery', 'ASSETS'], ['Bought Computer', 'ASSETS'], ['Trade Debtors', 'ASSETS'],
          ['Closing Stock', 'ASSETS'], ['Prepaid Insurance', 'ASSETS'],
          ['Bank Loan', 'LIABILITIES'], ['Trade Creditors', 'LIABILITIES'], ['Bank Overdraft', 'LIABILITIES'],
          ['Bills Payable', 'LIABILITIES'], ['Unpaid Salary', 'LIABILITIES'], ['Outstanding Rent', 'LIABILITIES'],
          ['Took Business Loan', 'LIABILITIES'], ['Unearned Income', 'LIABILITIES'],
          ['Sales Revenue', 'INCOME'], ['Received Commission', 'INCOME'], ['Interest Received', 'INCOME'],
          ['Rent Received', 'INCOME'], ['Service Fees Earned', 'INCOME'], ['Discount Received', 'INCOME'],
          ['Sold Goods for Cash', 'INCOME'], ['Dividend Received', 'INCOME'],
          ['Paid Office Rent', 'EXPENSES'], ['Staff Salaries', 'EXPENSES'], ['Electricity Bill', 'EXPENSES'],
          ['Advertisement Cost', 'EXPENSES'], ['Factory Wages', 'EXPENSES'], ['Paid Insurance', 'EXPENSES'],
          ['Bought Stationery', 'EXPENSES'], ['Discount Allowed', 'EXPENSES']
        ]
      }
    ]
  },
  {
    order: 11,
    slug: 'boardroom-blitz',
    title: 'Hoops',
    icon: '🏀',
    summary: '2 stages, 13 shots total (Stage 1: 6 of 8 random; Stage 2: 7 Decisions + Blocker). Scoring: +125 Swish, +100 Bucket, −40 Wrong, −30 Shot Clock.',
    sections: [
      {
        heading: 'Stage 1 — Accounting vs. Finance (8 Scenarios)',
        columns: ['Business Scenario', 'Correct Hoop', 'Explanation'],
        rows: [
          ['Record daily sales invoices & vouchers accurately.', 'Accounting', 'Accounting records, classifies, and summarises past transactions.'],
          ['Evaluate future expansion risks & value creation.', 'Finance', 'Finance looks forward — evaluating opportunities, risks, and value creation.'],
          ['Explain what happened last year with compliant reports.', 'Accounting', 'Accounting answers "What happened?" with accuracy and compliance.'],
          ['Decide what we should do next & where to invest funds.', 'Finance', 'Finance uses data to answer "What should we do next?"'],
          ['Analyse statements to compare business alternatives.', 'Finance', 'Accounting prepares statements; Finance analyses them for decisions.'],
          ['Ensure bookkeeping obeys exact accounting rules.', 'Accounting', 'Accuracy and regulatory compliance are core pillars of Accounting.'],
          ['Plan capital allocation to build long-term wealth.', 'Finance', 'Planning and long-term wealth creation sit at the heart of Finance.'],
          ['Summarise last quarter receipts into formal statements.', 'Accounting', 'Summarising & reporting historical records is Accounting.']
        ]
      },
      {
        heading: 'Stage 2 — Department Decisions + Blocker (7 Scenarios)',
        columns: ['Department Decision', 'Correct Impact', 'Explanation'],
        rows: [
          ['Offer extra customer discounts to close deals faster!', 'Lower Revenue & Margin', 'Sales discounts reduce revenue per unit and squeeze profit margins.'],
          ['Launch a big nationwide advertising campaign!', 'Higher Expense → Future Sales', 'Ad campaigns increase expenses now aiming for potential future revenue.'],
          ['Recruit 10 additional full-time employees!', 'Higher Salary & Staff Costs', 'Recruiting staff increases recurring salary and employee-related costs.'],
          ['Expand factory floor to increase production capacity!', 'Higher Investment & Running Cost', 'Expanding production capacity requires higher investment and operating costs.'],
          ['Buy raw materials in massive bulk for a discount!', 'Cost Savings, Higher Inventory', 'Bulk buying lowers unit cost, but ties up cash in higher inventory investment!'],
          ['Streamline workflow & improve process efficiency!', 'Reduced Operating Costs', 'Improving process efficiency removes waste and reduces operating costs.'],
          ['Implement company-wide workflow automation!', 'Upfront Cost → Long-Term Savings', 'IT automation needs upfront investment now to unlock long-term savings.']
        ]
      }
    ]
  }
];

module.exports = { ANSWER_KEY };
