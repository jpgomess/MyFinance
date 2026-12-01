# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary user: an individual (pessoa física) managing personal finances day to day, on both mobile and desktop. They want to record income, expenses and transfers quickly, categorize them, and understand where their money went without friction.

## Product Purpose

MyFinance is a web app for personal finance tracking for Brazil. It records income, expenses and transfers, organizes them by category and account, and offers a monthly dashboard with comparative analysis: monthly evolution, category variation, spending patterns and automatic insights. Success means a user can log a transaction and understand their financial picture in seconds.

## Positioning

Simplicity and clarity: the differentiator is frictionless entry and an immediately readable picture of money flow, not feature breadth. Competes on ease of use rather than on power-user depth.

## Operating Context

Brazilian users, pt-BR locale, money in BRL cents. Workflows: manual entry of transactions, OFX statement import (income/expenses), account and category management, monthly review via dashboard tabs (overview, categories, patterns), drill-down from any number to the filtered transaction list. Auth by email/password via Supabase.

## Capabilities and Constraints

- Next.js 16 (App Router, TypeScript strict) + React 19
- Supabase (PostgreSQL, Auth, RLS)
- Tailwind CSS 4 + shadcn/ui (Base UI) + Recharts
- Money stored as integer cents (bigint); no floats
- Accounts/categories with transactions cannot be deleted (FK restrict)
- Transfers are a single row, no category
- Dashboard shows 200 latest transactions; aggregates paginate in 1000-row blocks
- Current scope excludes statement transfers classification, automatic categorization, receipts, subscription, sharing

## Brand Commitments

No established brand assets, logo, or binding palette. Tone: clear, direct, trustworthy, in pt-BR. Open decision: visual identity to be defined during design work.

## Evidence on Hand

- README.md and BACKLOG.md document product scope and decisions
- Supabase migrations in supabase/migrations/
- shadcn/ui component library in src/components/ui/

## Product Principles

- Clarity over density: every number and action should be understandable at a glance.
- Speed of entry: logging a transaction must take seconds, not minutes.
- Trust through transparency: money values, balances and sources are always explicit.
- Consistency: patterns repeat across accounts, categories and transactions.
- Mobile-first readability without sacrificing desktop efficiency.

## Accessibility & Inclusion

No product-specific accessibility standard recorded yet; follow WCAG 2.1 AA as baseline. pt-BR locale and currency formatting required.

