import { useMemo, useState, type FormEvent } from 'react'
import { NavLink, Route, Routes } from 'react-router-dom'
import { getFinanceState, isSupabaseConfigured, saveFinanceState, signIn, type Session } from './lib/supabase'
import {
  BarChart3,
  CreditCard,
  Landmark,
  LayoutGrid,
  PiggyBank,
  Plus,
  Receipt,
  Settings,
  Target,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react'

type Category = {
  id: string
  name: string
  color: string
  icon: string
  subcategories: string[]
}

type CardItem = {
  id: string
  name: string
  bank: string
  brand: string
  color: string
  limit: number
  available: number
  closingDay: number
  paymentDay: number
  active: boolean
}

type Account = {
  id: string
  name: string
  bank: string
  type: string
  balance: number
  color: string
}

type Income = {
  id: string
  name: string
  amount: number
  date: string
  category: string
  type: string
  notes: string
}

type Expense = {
  id: string
  name: string
  amount: number
  categoryId: string
  subcategory: string
  date: string
  cardId: string
  accountId: string
  paymentMethod: string
  installment: boolean
  installmentsTotal: number
  currentInstallment: number
  recurring: boolean
  notes: string
}

type Goal = {
  id: string
  name: string
  target: number
  current: number
  deadline: string
}

type Planning = {
  monthlyBudget: number
  savingsGoal: number
  alertThreshold: number
}

type Settings = {
  currency: string
  theme: string
  language: string
}

type AppState = {
  categories: Category[]
  cards: CardItem[]
  accounts: Account[]
  incomes: Income[]
  expenses: Expense[]
  goals: Goal[]
  planning: Planning
  settings: Settings
}

const CHART_COLORS = [
  '#ff6b6b', '#4ecdc4', '#ffe66d', '#95e1d3', '#f38181', '#aa96da',
  '#fcbad3', '#a8e6cf', '#ffd3b6', '#ffaaa5', '#ff8b94', '#a8dadc',
  '#457b9d', '#1d3557', '#e63946', '#f77f00', '#06a77d', '#d62828',
  '#f77f00', '#06d6a0', '#fcbf49', '#eae2b7', '#003049', '#669bbc'
]

// Mantidos apenas para compatibilidade durante a migração de instalações antigas.
// O fluxo ativo de autenticação e dados usa Supabase.
type AuthUser = {
  id: string
  name: string
  email: string
  passwordHash: string
  financeState: AppState
}

type AuthStore = {
  users: AuthUser[]
  currentUserId: string | null
}

const hashPassword = (password: string) => password
const createUserProfile = (name: string, email: string, password: string, financeState: AppState): AuthUser => ({
  id: crypto.randomUUID(),
  name,
  email,
  passwordHash: hashPassword(password),
  financeState,
})

const createInitialState = (): AppState => ({
  categories: [
    { id: 'cat-1', name: 'Alimentação', color: '#f59e0b', icon: '🥑', subcategories: ['Mercado', 'Restaurante'] },
    { id: 'cat-2', name: 'Transporte', color: '#38bdf8', icon: '🚌', subcategories: ['Combustível', 'Uber'] },
    { id: 'cat-3', name: 'Lazer', color: '#8b5cf6', icon: '🎮', subcategories: ['Streaming', 'Viagens'] },
  ],
  cards: [
    { id: 'card-1', name: 'Nubank', bank: 'Nubank', brand: 'Mastercard', color: '#7c3aed', limit: 4000, available: 2100, closingDay: 10, paymentDay: 25, active: true },
  ],
  accounts: [
    { id: 'acc-1', name: 'Conta corrente', bank: 'Itaú', type: 'Corrente', balance: 5400, color: '#0ea5e9' },
  ],
  incomes: [
    { id: 'inc-1', name: 'Salário', amount: 3000, date: '2026-07-01', category: 'Salário', type: 'Fixo', notes: 'Recebimento mensal' },
    { id: 'inc-2', name: 'Freelance', amount: 800, date: '2026-07-05', category: 'Freelance', type: 'Extra', notes: 'Projeto de design' },
  ],
  expenses: [
    { id: 'exp-1', name: 'Mercado', amount: 650, categoryId: 'cat-1', subcategory: 'Mercado', date: '2026-07-02', cardId: 'card-1', accountId: 'acc-1', paymentMethod: 'Cartão', installment: false, installmentsTotal: 1, currentInstallment: 1, recurring: false, notes: 'Compras semanais' },
    { id: 'exp-2', name: 'Combustível', amount: 180, categoryId: 'cat-2', subcategory: 'Combustível', date: '2026-07-08', cardId: 'card-1', accountId: 'acc-1', paymentMethod: 'Cartão', installment: false, installmentsTotal: 1, currentInstallment: 1, recurring: false, notes: 'Abastecimento' },
  ],
  goals: [
    { id: 'goal-1', name: 'Reserva de emergência', target: 20000, current: 12800, deadline: '2026-12-31' },
  ],
  planning: { monthlyBudget: 3000, savingsGoal: 1500, alertThreshold: 80 },
  settings: { currency: 'BRL', theme: 'Escuro', language: 'Português' },
})

const navItems = [
  { label: 'Dashboard', href: '/', icon: LayoutGrid },
  { label: 'Receitas', href: '/receitas', icon: TrendingUp },
  { label: 'Gastos', href: '/gastos', icon: Receipt },
  { label: 'Cartões', href: '/cartoes', icon: CreditCard },
  { label: 'Contas', href: '/contas', icon: Landmark },
  { label: 'Categorias', href: '/categorias', icon: Wallet },
  { label: 'Metas', href: '/metas', icon: Target },
  { label: 'Planejamento', href: '/planejamento', icon: BarChart3 },
  { label: 'Configurações', href: '/configuracoes', icon: Settings },
]

const surfaceClassName = 'luxury-surface rounded-[30px] border border-white/15 bg-slate-900/70 p-6 shadow-[0_24px_90px_rgba(0,0,0,0.4)] backdrop-blur-2xl transition-all duration-500 hover:-translate-y-1 hover:border-cyan-400/30 hover:shadow-[0_30px_100px_rgba(34,211,238,0.16)]'
const cardClassName = 'luxury-card rounded-[24px] border border-white/15 bg-slate-900/70 p-5 shadow-[0_18px_55px_rgba(0,0,0,0.28)] backdrop-blur-2xl transition-all duration-500 hover:-translate-y-1 hover:border-cyan-400/30 hover:shadow-[0_24px_70px_rgba(34,211,238,0.12)]'

const currencyFormatter = (value: number, currency: string) => {
  const formatter = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: currency === 'USD' ? 'USD' : 'BRL',
  })
  return formatter.format(value)
}

function Field({ label, hint, children, className = '' }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`.trim()}>
      <span className="mb-1.5 block text-sm font-medium text-slate-200">{label}</span>
      {hint ? <span className="mb-2 block text-xs text-slate-400">{hint}</span> : null}
      {children}
    </label>
  )
}

function DonutChart({ incomes, expenses, categories, currency, period }: { incomes: Income[]; expenses: Expense[]; categories: Category[]; currency: string; period: 'monthly' | 'yearly' }) {
  const incomeTotal = incomes.reduce((sum, item) => sum + item.amount, 0)
  const expenseTotal = expenses.reduce((sum, item) => sum + item.amount, 0)
  const available = Math.max(0, incomeTotal - expenseTotal)

  const segments = useMemo(() => {
    const expenseSegments = expenses
      .map((expense, index) => {
        const category = categories.find((item) => item.id === expense.categoryId)
        const colorIndex = index % CHART_COLORS.length
        return {
          label: expense.name,
          value: expense.amount,
          color: CHART_COLORS[colorIndex],
          detail: category?.name || 'Sem categoria',
        }
      })
      .filter((item) => item.value > 0)

    return [{ label: 'Salário restante', value: available, color: '#10b981', detail: 'Restante da renda' }, ...expenseSegments]
  }, [available, categories, expenses])

  const radius = 56
  const circumference = 2 * Math.PI * radius
  let offset = 0

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="rounded-3xl border border-white/10 bg-slate-800/50 p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-white">Pizza do salário</p>
            <p className="text-xs sm:text-sm text-slate-400">{period === 'monthly' ? 'Visão mensal' : 'Visão anual'}</p>
          </div>
          <div className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs sm:text-sm text-cyan-200">{currencyFormatter(incomeTotal, currency)}</div>
        </div>
        {segments.some((segment) => segment.value > 0) ? (
          <div className="mt-4 flex flex-col items-center gap-4 lg:flex-row lg:items-center lg:justify-between">
            <svg viewBox="0 0 180 180" className="h-40 w-40 shrink-0 sm:h-48 sm:w-48">
              <circle cx="90" cy="90" r={radius} fill="none" stroke="#111827" strokeWidth="24" />
              {segments.map((segment, index) => {
                const segmentLength = incomeTotal > 0 ? (segment.value / incomeTotal) * circumference : 0
                const dash = `${segmentLength} ${circumference - segmentLength}`
                const currentOffset = -offset
                offset += segmentLength
                if (segment.value <= 0) return null
                return (
                  <circle
                    key={`${segment.label}-${index}`}
                    cx="90"
                    cy="90"
                    r={radius}
                    fill="none"
                    stroke={segment.color}
                    strokeWidth="24"
                    strokeDasharray={dash}
                    strokeDashoffset={currentOffset}
                    transform="rotate(-90 90 90)"
                  />
                )
              })}
            </svg>
            <div className="w-full space-y-2 sm:space-y-3">
              {segments.filter((segment) => segment.value > 0).map((segment, index) => {
                const share = incomeTotal > 0 ? Math.round((segment.value / incomeTotal) * 100) : 0
                return (
                  <div key={`${segment.label}-${index}`} className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-900/60 px-3 py-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: segment.color }} />
                      <div className="min-w-0">
                        <p className="truncate text-xs sm:text-sm text-slate-300">{segment.label}</p>
                        <p className="truncate text-xs text-slate-500">{segment.detail} • {share}%</p>
                      </div>
                    </div>
                    <span className="ml-2 shrink-0 text-xs sm:text-sm font-semibold text-white">{currencyFormatter(segment.value, currency)}</span>
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-white/10 p-6 text-center text-xs sm:text-sm text-slate-400">Adicione um salário e alguns gastos para ver a pizza se formar.</div>
        )}
      </div>
      <div className="space-y-3 rounded-3xl border border-white/10 bg-slate-800/50 p-4">
        <div className="rounded-2xl border border-cyan-400/20 bg-cyan-500/10 p-4">
          <p className="text-xs sm:text-sm text-cyan-200">Resumo do período</p>
          <p className="mt-1 text-xl sm:text-2xl font-semibold text-white">{currencyFormatter(expenseTotal, currency)}</p>
          <p className="mt-1 text-xs sm:text-sm text-slate-400">Gastando no período</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 text-xs sm:text-sm text-slate-400">
          <p className="font-medium text-slate-200">Como usar</p>
          <p className="mt-2">Cada gasto corta um pouco da sua fatia. O gráfico mostra o restante e para onde vai o dinheiro.</p>
        </div>
      </div>
    </div>
  )
}

function DashboardPage({ state }: { state: AppState }) {
  const [period, setPeriod] = useState<'monthly' | 'yearly'>('monthly')
  const now = new Date()
  const visibleIncomes = useMemo(() => state.incomes.filter((income) => {
    const date = new Date(income.date)
    if (period === 'monthly') {
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()
    }
    return date.getFullYear() === now.getFullYear()
  }), [period, state.incomes, now])

  const visibleExpenses = useMemo(() => state.expenses.filter((expense) => {
    const date = new Date(expense.date)
    if (period === 'monthly') {
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()
    }
    return date.getFullYear() === now.getFullYear()
  }), [period, state.expenses, now])

  const incomeTotal = useMemo(() => visibleIncomes.reduce((sum, item) => sum + item.amount, 0), [visibleIncomes])
  const expenseTotal = useMemo(() => visibleExpenses.reduce((sum, item) => sum + item.amount, 0), [visibleExpenses])
  const reserved = useMemo(() => state.goals.reduce((sum, item) => sum + item.current, 0), [state.goals])
  const savings = incomeTotal - expenseTotal
  const spendPercent = incomeTotal > 0 ? Math.round((expenseTotal / incomeTotal) * 100) : 0

  return (
    <div className="space-y-6">
      <section className={`${surfaceClassName} bg-gradient-to-br from-cyan-500/15 via-slate-900/70 to-violet-500/10`}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Visão geral</p>
            <h1 className="mt-2 text-3xl font-semibold text-white">Painel financeiro simples e claro</h1>
            <p className="mt-3 max-w-2xl text-sm text-slate-400">Veja seu salário, os gastos e o que sobra em um único lugar, com uma visualização fácil de entender.</p>
          </div>
          <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 px-4 py-3 text-sm text-cyan-200 shadow-[0_10px_30px_rgba(34,211,238,0.12)]">
            Saldo disponível: <span className="ml-2 font-semibold text-white">{currencyFormatter(savings, state.settings.currency)}</span>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { title: 'Receita do período', value: currencyFormatter(incomeTotal, state.settings.currency), hint: 'Receitas do mês ou do ano' },
          { title: 'Gastos do período', value: currencyFormatter(expenseTotal, state.settings.currency), hint: `${spendPercent}% do salário já usado` },
          { title: 'Saldo do período', value: currencyFormatter(savings, state.settings.currency), hint: 'Valor restante após os gastos' },
          { title: 'Total reservado', value: currencyFormatter(reserved, state.settings.currency), hint: 'Valor acumulado nas metas' },
          { title: 'Receitas cadastradas', value: `${state.incomes.length}`, hint: 'Itens salvos na sua lista' },
          { title: 'Despesas cadastradas', value: `${state.expenses.length}`, hint: 'Itens salvos na sua lista' },
        ].map((card) => (
          <div key={card.title} className={`${cardClassName} bg-gradient-to-br from-slate-900/80 to-slate-900/60`}>
            <p className="text-xs sm:text-sm text-slate-400">{card.title}</p>
            <p className="mt-3 text-xl sm:text-2xl font-semibold text-white">{card.value}</p>
            <p className="mt-2 text-xs sm:text-sm text-emerald-400">{card.hint}</p>
          </div>
        ))}
      </div>

      <section className={`${surfaceClassName} bg-gradient-to-br from-slate-900/80 to-slate-900/60`}>
        <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">Gráfico visual de gastos</h2>
            <p className="text-xs sm:text-sm text-slate-400">A pizza mostra o salário restante e como cada gasto corta essa fatia.</p>
          </div>
          <div className="flex rounded-full border border-white/10 bg-slate-800/80 p-1">
            {(['monthly', 'yearly'] as const).map((option) => (
              <button key={option} onClick={() => setPeriod(option)} className={`rounded-full px-3 py-1.5 text-xs sm:text-sm transition-all ${period === option ? 'bg-cyan-500 text-white' : 'text-slate-300 hover:text-white'}`}>
                {option === 'monthly' ? 'Mensal' : 'Anual'}
              </button>
            ))}
          </div>
        </div>
        <DonutChart incomes={visibleIncomes} expenses={visibleExpenses} categories={state.categories} currency={state.settings.currency} period={period} />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_0.9fr]">
        <section className="rounded-[24px] border border-white/10 bg-slate-900/70 p-6 shadow-lg shadow-black/10">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">Resumo rápido</h2>
              <p className="text-sm text-slate-400">Receitas, despesas e metas em andamento</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="rounded-2xl bg-slate-800/70 p-4"><p className="text-sm text-slate-400">Receitas cadastradas</p><p className="mt-1 text-xl font-semibold text-white">{state.incomes.length}</p></div>
            <div className="rounded-2xl bg-slate-800/70 p-4"><p className="text-sm text-slate-400">Despesas cadastradas</p><p className="mt-1 text-xl font-semibold text-white">{state.expenses.length}</p></div>
            <div className="rounded-2xl bg-slate-800/70 p-4"><p className="text-sm text-slate-400">Metas ativas</p><p className="mt-1 text-xl font-semibold text-white">{state.goals.length}</p></div>
          </div>
        </section>

        <section className="rounded-[24px] border border-white/10 bg-slate-900/70 p-6 shadow-lg shadow-black/10">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-amber-400/10 p-3 text-amber-300"><PiggyBank size={20} /></div>
            <div>
              <h2 className="text-lg font-semibold text-white">Planejamento</h2>
              <p className="text-sm text-slate-400">Limites e alertas financeiros</p>
            </div>
          </div>
          <div className="mt-6 space-y-4">
            {[
              { label: 'Meta de economia', value: `${Math.min(100, Math.round((savings / state.planning.savingsGoal) * 100))}%`, color: 'from-cyan-500 to-cyan-400' },
              { label: 'Limite mensal', value: `${Math.min(100, Math.round((expenseTotal / state.planning.monthlyBudget) * 100))}%`, color: 'from-amber-500 to-orange-400' },
              { label: 'Cartões ativos', value: `${state.cards.filter((card) => card.active).length}`, color: 'from-violet-500 to-purple-400' },
            ].map((item) => (
              <div key={item.label}>
                <div className="mb-2 flex justify-between text-sm text-slate-300"><span>{item.label}</span><span>{item.value}</span></div>
                <div className="h-2 rounded-full bg-slate-800"><div className={`h-2 rounded-full bg-gradient-to-r ${item.color}`} style={{ width: item.value }} /></div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

function ReceitasPage({ state, onAddIncome, onDeleteIncome, onUpdateIncome }: { state: AppState; onAddIncome: (income: Omit<Income, 'id'>) => void; onDeleteIncome: (id: string) => void; onUpdateIncome: (income: Income) => void }) {
  const [form, setForm] = useState<Omit<Income, 'id'>>({ name: '', amount: 0, date: new Date().toISOString().slice(0, 10), category: '', type: 'Fixo', notes: '' })
  const [editingId, setEditingId] = useState<string | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!form.name || !form.amount) return
    if (editingId) {
      onUpdateIncome({ id: editingId, ...form, amount: Number(form.amount) })
      setEditingId(null)
    } else {
      onAddIncome({ ...form, amount: Number(form.amount) })
    }
    setForm({ name: '', amount: 0, date: new Date().toISOString().slice(0, 10), category: '', type: 'Fixo', notes: '' })
  }

  const editIncome = (income: Income) => {
    setEditingId(income.id)
    setForm({ name: income.name, amount: income.amount, date: income.date, category: income.category, type: income.type, notes: income.notes })
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-black/20 backdrop-blur">
        <h2 className="text-2xl font-semibold text-white">Receitas</h2>
        <p className="mt-2 text-sm text-slate-400">Cadastre e organize seus recebimentos.</p>
      </section>
      <form onSubmit={submit} className="space-y-4 rounded-[24px] border border-white/10 bg-slate-900/70 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <input className="rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Nome" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          <input className="rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" type="number" placeholder="Valor" value={form.amount} onChange={(event) => setForm({ ...form, amount: Number(event.target.value) })} />
          <input className="rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
          <input className="rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Categoria" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
          <input className="rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Tipo" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} />
          <textarea className="rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white sm:col-span-2" placeholder="Observações" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
        </div>
        <button className="flex items-center gap-2 rounded-2xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-white" type="submit">
          <Plus size={16} /> {editingId ? 'Salvar alterações' : 'Adicionar receita'}
        </button>
      </form>
      <div className="space-y-3 rounded-[24px] border border-white/10 bg-slate-900/70 p-6">
        {state.incomes.map((income) => (
          <div key={income.id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-800/60 p-4">
            <div>
              <p className="font-semibold text-white">{income.name}</p>
              <p className="text-sm text-slate-400">{income.category} • {income.date}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-semibold text-emerald-400">{currencyFormatter(income.amount, state.settings.currency)}</span>
              <button className="text-sm text-cyan-300" onClick={() => editIncome(income)}>Editar</button>
              <button className="text-sm text-rose-300" onClick={() => onDeleteIncome(income.id)}><Trash2 size={16} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function GastosPage({ state, onAddExpense, onDeleteExpense, onUpdateExpense }: { state: AppState; onAddExpense: (expense: Omit<Expense, 'id'>) => void; onDeleteExpense: (id: string) => void; onUpdateExpense: (expense: Expense) => void }) {
  const [form, setForm] = useState<Omit<Expense, 'id'>>({ name: '', amount: 0, categoryId: state.categories[0]?.id ?? '', subcategory: '', date: new Date().toISOString().slice(0, 10), cardId: state.cards[0]?.id ?? '', accountId: state.accounts[0]?.id ?? '', paymentMethod: 'Cartão', installment: false, installmentsTotal: 1, currentInstallment: 1, recurring: false, notes: '' })
  const [editingId, setEditingId] = useState<string | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!form.name || !form.amount) return
    if (editingId) {
      onUpdateExpense({ id: editingId, ...form, amount: Number(form.amount), installmentsTotal: Number(form.installmentsTotal), currentInstallment: Number(form.currentInstallment) })
      setEditingId(null)
    } else {
      onAddExpense({ ...form, amount: Number(form.amount), installmentsTotal: Number(form.installmentsTotal), currentInstallment: Number(form.currentInstallment) })
    }
    setForm({ name: '', amount: 0, categoryId: state.categories[0]?.id ?? '', subcategory: '', date: new Date().toISOString().slice(0, 10), cardId: state.cards[0]?.id ?? '', accountId: state.accounts[0]?.id ?? '', paymentMethod: 'Cartão', installment: false, installmentsTotal: 1, currentInstallment: 1, recurring: false, notes: '' })
  }

  const editExpense = (expense: Expense) => {
    setEditingId(expense.id)
    setForm({ name: expense.name, amount: expense.amount, categoryId: expense.categoryId, subcategory: expense.subcategory, date: expense.date, cardId: expense.cardId, accountId: expense.accountId, paymentMethod: expense.paymentMethod, installment: expense.installment, installmentsTotal: expense.installmentsTotal, currentInstallment: expense.currentInstallment, recurring: expense.recurring, notes: expense.notes })
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-black/20 backdrop-blur">
        <h2 className="text-2xl font-semibold text-white">Gastos</h2>
        <p className="mt-2 text-sm text-slate-400">Controle despesas, categorias e cartões.</p>
      </section>
      <form onSubmit={submit} className="space-y-4 rounded-[24px] border border-white/10 bg-slate-900/70 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <input className="rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Nome" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          <input className="rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" type="number" placeholder="Valor" value={form.amount} onChange={(event) => setForm({ ...form, amount: Number(event.target.value) })} />
          <input className="rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
          <select className="rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}>
            {state.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
          <input className="rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Subcategoria" value={form.subcategory} onChange={(event) => setForm({ ...form, subcategory: event.target.value })} />
          <select className="rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" value={form.cardId} onChange={(event) => setForm({ ...form, cardId: event.target.value })}>
            {state.cards.map((card) => <option key={card.id} value={card.id}>{card.name}</option>)}
          </select>
          <select className="rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" value={form.accountId} onChange={(event) => setForm({ ...form, accountId: event.target.value })}>
            {state.accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
          </select>
          <input className="rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Forma de pagamento" value={form.paymentMethod} onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })} />
          <input className="rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" type="number" placeholder="Parcelas" value={form.installmentsTotal} onChange={(event) => setForm({ ...form, installmentsTotal: Number(event.target.value) })} />
          <input className="rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" type="number" placeholder="Parcela atual" value={form.currentInstallment} onChange={(event) => setForm({ ...form, currentInstallment: Number(event.target.value) })} />
          <label className="flex items-center gap-2 text-sm text-slate-300"><input type="checkbox" checked={form.installment} onChange={(event) => setForm({ ...form, installment: event.target.checked })} /> Parcelado</label>
          <label className="flex items-center gap-2 text-sm text-slate-300"><input type="checkbox" checked={form.recurring} onChange={(event) => setForm({ ...form, recurring: event.target.checked })} /> Recorrente</label>
          <textarea className="rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white sm:col-span-2" placeholder="Observações" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
        </div>
        <button className="flex items-center gap-2 rounded-2xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-white" type="submit">
          <Plus size={16} /> {editingId ? 'Salvar alterações' : 'Adicionar gasto'}
        </button>
      </form>
      <div className="space-y-3 rounded-[24px] border border-white/10 bg-slate-900/70 p-6">
        {state.expenses.map((expense) => (
          <div key={expense.id} className="rounded-2xl border border-white/10 bg-slate-800/60 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-white">{expense.name}</p>
                <p className="text-sm text-slate-400">{expense.date} • {expense.paymentMethod}</p>
              </div>
              <span className="font-semibold text-rose-400">{currencyFormatter(expense.amount, state.settings.currency)}</span>
            </div>
            <div className="mt-3 flex items-center justify-between text-sm text-slate-400">
              <span>{state.categories.find((category) => category.id === expense.categoryId)?.name ?? 'Sem categoria'}</span>
              <div className="flex items-center gap-3">
                <button className="text-cyan-300" onClick={() => editExpense(expense)}>Editar</button>
                <button className="text-rose-300" onClick={() => onDeleteExpense(expense.id)}><Trash2 size={16} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function CategoriasPage({ state, onAddCategory, onDeleteCategory, onUpdateCategory }: { state: AppState; onAddCategory: (category: Omit<Category, 'id'>) => void; onDeleteCategory: (id: string) => void; onUpdateCategory: (category: Category) => void }) {
  const [form, setForm] = useState<Omit<Category, 'id'>>({ name: '', color: '#38bdf8', icon: '💳', subcategories: [] })
  const [editingId, setEditingId] = useState<string | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!form.name) return
    if (editingId) {
      onUpdateCategory({ id: editingId, ...form, subcategories: form.subcategories.filter(Boolean) })
      setEditingId(null)
    } else {
      onAddCategory({ ...form, subcategories: form.subcategories.filter(Boolean) })
    }
    setForm({ name: '', color: '#38bdf8', icon: '💳', subcategories: [] })
  }

  const editCategory = (category: Category) => {
    setEditingId(category.id)
    setForm({ name: category.name, color: category.color, icon: category.icon, subcategories: category.subcategories })
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-black/20 backdrop-blur">
        <h2 className="text-2xl font-semibold text-white">Categorias</h2>
      </section>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <form onSubmit={submit} className="space-y-4 rounded-[24px] border border-white/10 bg-slate-900/70 p-6">
          <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Nome" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Ícone" value={form.icon} onChange={(event) => setForm({ ...form, icon: event.target.value })} />
          <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" type="color" value={form.color} onChange={(event) => setForm({ ...form, color: event.target.value })} />
          <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Subcategorias separadas por vírgula" value={form.subcategories.join(',')} onChange={(event) => setForm({ ...form, subcategories: event.target.value.split(',').map((item) => item.trim()).filter(Boolean) })} />
          <button className="flex items-center gap-2 rounded-2xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-white" type="submit">
            <Plus size={16} /> {editingId ? 'Salvar categoria' : 'Adicionar categoria'}
          </button>
        </form>
        <div className="space-y-3 rounded-[24px] border border-white/10 bg-slate-900/70 p-6">
          {state.categories.map((category) => (
            <div key={category.id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-800/60 p-4">
              <div className="flex items-center gap-3">
                <span className="text-xl">{category.icon}</span>
                <div>
                  <p className="font-semibold text-white">{category.name}</p>
                  <p className="text-sm text-slate-400">{category.subcategories.join(', ') || 'Sem subcategorias'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button className="text-cyan-300" onClick={() => editCategory(category)}>Editar</button>
                <button className="text-rose-300" onClick={() => onDeleteCategory(category.id)}><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function CartoesPage({ state, onAddCard, onDeleteCard, onUpdateCard }: { state: AppState; onAddCard: (card: Omit<CardItem, 'id'>) => void; onDeleteCard: (id: string) => void; onUpdateCard: (card: CardItem) => void }) {
  const [form, setForm] = useState<Omit<CardItem, 'id'>>({ name: '', bank: '', brand: '', color: '#7c3aed', limit: 0, available: 0, closingDay: 1, paymentDay: 1, active: true })
  const [editingId, setEditingId] = useState<string | null>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!form.name) return
    if (editingId) {
      onUpdateCard({ id: editingId, ...form })
      setEditingId(null)
    } else {
      onAddCard(form)
    }
    setForm({ name: '', bank: '', brand: '', color: '#7c3aed', limit: 0, available: 0, closingDay: 1, paymentDay: 1, active: true })
  }

  const editCard = (card: CardItem) => {
    setEditingId(card.id)
    setForm({ name: card.name, bank: card.bank, brand: card.brand, color: card.color, limit: card.limit, available: card.available, closingDay: card.closingDay, paymentDay: card.paymentDay, active: card.active })
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-black/20 backdrop-blur">
        <h2 className="text-2xl font-semibold text-white">Cartões</h2>
        <p className="mt-2 text-sm text-slate-400">Adicione seus cartões com campos guiados para não ficar em dúvida na hora de preencher.</p>
      </section>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <form onSubmit={submit} className="space-y-4 rounded-[24px] border border-white/10 bg-slate-900/70 p-6">
          <Field label="Nome do cartão" hint="Ex.: Nubank, Itaú ou Visa">
            <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Ex.: Nubank" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </Field>
          <Field label="Banco emissor" hint="Nome do banco responsável">
            <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Ex.: Nubank" value={form.bank} onChange={(event) => setForm({ ...form, bank: event.target.value })} />
          </Field>
          <Field label="Bandeira" hint="Visa, Mastercard ou outra">
            <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Ex.: Mastercard" value={form.brand} onChange={(event) => setForm({ ...form, brand: event.target.value })} />
          </Field>
          <Field label="Limite do cartão" hint="Valor total do limite">
            <input
              className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white"
              type="text"
              inputMode="decimal"
              placeholder="Ex.: 4000"
              value={form.limit === 0 ? '' : form.limit}
              onChange={(event) => setForm({ ...form, limit: Number(event.target.value) || 0 })}
            />
          </Field>
          <Field label="Valor disponível" hint="Quanto ainda pode ser usado">
            <input
              className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white"
              type="text"
              inputMode="decimal"
              placeholder="Ex.: 2100"
              value={form.available === 0 ? '' : form.available}
              onChange={(event) => setForm({ ...form, available: Number(event.target.value) || 0 })}
            />
          </Field>
          <Field label="Cor do cartão">
            <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" type="color" value={form.color} onChange={(event) => setForm({ ...form, color: event.target.value })} />
          </Field>
          <label className="flex items-center gap-2 text-sm text-slate-300"><input type="checkbox" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} /> Cartão ativo</label>
          <button className="flex items-center gap-2 rounded-2xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-white" type="submit"><Plus size={16} /> {editingId ? 'Salvar cartão' : 'Adicionar cartão'}</button>
        </form>
        <div className="space-y-3 rounded-[24px] border border-white/10 bg-slate-900/70 p-6">
          {state.cards.map((card) => (
            <div key={card.id} className="rounded-2xl border border-white/10 bg-slate-800/60 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-white">{card.name}</p>
                  <p className="text-sm text-slate-400">{card.bank} • {card.brand}</p>
                </div>
                <span className="text-sm text-cyan-300">{card.active ? 'Ativo' : 'Inativo'}</span>
              </div>
              <div className="mt-3 flex items-center justify-between text-sm text-slate-400">
                <span>Limite: {currencyFormatter(card.limit, state.settings.currency)}</span>
                <div className="flex items-center gap-3">
                  <button className="text-cyan-300" onClick={() => editCard(card)}>Editar</button>
                  <button className="text-rose-300" onClick={() => onDeleteCard(card.id)}><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function ContasPage({ state, onAddAccount, onDeleteAccount, onUpdateAccount }: { state: AppState; onAddAccount: (account: Omit<Account, 'id'>) => void; onDeleteAccount: (id: string) => void; onUpdateAccount: (account: Account) => void }) {
  const [form, setForm] = useState<Omit<Account, 'id'>>({ name: '', bank: '', type: 'Corrente', balance: 0, color: '#0ea5e9' })
  const [editingId, setEditingId] = useState<string | null>(null)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!form.name) return
    if (editingId) {
      onUpdateAccount({ id: editingId, ...form })
      setEditingId(null)
    } else {
      onAddAccount(form)
    }
    setForm({ name: '', bank: '', type: 'Corrente', balance: 0, color: '#0ea5e9' })
  }

  const editAccount = (account: Account) => {
    setEditingId(account.id)
    setForm({ name: account.name, bank: account.bank, type: account.type, balance: account.balance, color: account.color })
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-black/20 backdrop-blur">
        <h2 className="text-2xl font-semibold text-white">Contas</h2>
      </section>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <form onSubmit={submit} className="space-y-4 rounded-[24px] border border-white/10 bg-slate-900/70 p-6">
          <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Nome" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Banco" value={form.bank} onChange={(event) => setForm({ ...form, bank: event.target.value })} />
          <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Tipo" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })} />
          <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" type="number" placeholder="Saldo atual" value={form.balance} onChange={(event) => setForm({ ...form, balance: Number(event.target.value) })} />
          <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" type="color" value={form.color} onChange={(event) => setForm({ ...form, color: event.target.value })} />
          <button className="flex items-center gap-2 rounded-2xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-white" type="submit"><Plus size={16} /> {editingId ? 'Salvar conta' : 'Adicionar conta'}</button>
        </form>
        <div className="space-y-3 rounded-[24px] border border-white/10 bg-slate-900/70 p-6">
          {state.accounts.map((account) => (
            <div key={account.id} className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-800/60 p-4">
              <div>
                <p className="font-semibold text-white">{account.name}</p>
                <p className="text-sm text-slate-400">{account.bank} • {account.type}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold text-emerald-400">{currencyFormatter(account.balance, state.settings.currency)}</span>
                <button className="text-cyan-300" onClick={() => editAccount(account)}>Editar</button>
                <button className="text-rose-300" onClick={() => onDeleteAccount(account.id)}><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function MetasPage({ state, onAddGoal, onDeleteGoal, onUpdateGoal }: { state: AppState; onAddGoal: (goal: Omit<Goal, 'id'>) => void; onDeleteGoal: (id: string) => void; onUpdateGoal: (goal: Goal) => void }) {
  const [form, setForm] = useState<Omit<Goal, 'id'>>({ name: '', target: 0, current: 0, deadline: new Date().toISOString().slice(0, 10) })
  const [editingId, setEditingId] = useState<string | null>(null)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!form.name) return
    if (editingId) {
      onUpdateGoal({ id: editingId, ...form, target: Number(form.target), current: Number(form.current) })
      setEditingId(null)
    } else {
      onAddGoal({ ...form, target: Number(form.target), current: Number(form.current) })
    }
    setForm({ name: '', target: 0, current: 0, deadline: new Date().toISOString().slice(0, 10) })
  }

  const editGoal = (goal: Goal) => {
    setEditingId(goal.id)
    setForm({ name: goal.name, target: goal.target, current: goal.current, deadline: goal.deadline })
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-black/20 backdrop-blur">
        <h2 className="text-2xl font-semibold text-white">Metas financeiras</h2>
      </section>
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <form onSubmit={submit} className="space-y-4 rounded-[24px] border border-white/10 bg-slate-900/70 p-6">
          <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" placeholder="Nome" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" type="number" placeholder="Valor objetivo" value={form.target} onChange={(event) => setForm({ ...form, target: Number(event.target.value) })} />
          <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" type="number" placeholder="Valor atual" value={form.current} onChange={(event) => setForm({ ...form, current: Number(event.target.value) })} />
          <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" type="date" value={form.deadline} onChange={(event) => setForm({ ...form, deadline: event.target.value })} />
          <button className="flex items-center gap-2 rounded-2xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-white" type="submit"><Plus size={16} /> {editingId ? 'Salvar meta' : 'Adicionar meta'}</button>
        </form>
        <div className="space-y-3 rounded-[24px] border border-white/10 bg-slate-900/70 p-6">
          {state.goals.map((goal) => (
            <div key={goal.id} className="rounded-2xl border border-white/10 bg-slate-800/60 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-white">{goal.name}</p>
                  <p className="text-sm text-slate-400">Prazo {goal.deadline}</p>
                </div>
                <span className="text-sm text-cyan-300">{Math.round((goal.current / goal.target) * 100)}%</span>
              </div>
              <div className="mt-3 h-2 rounded-full bg-slate-800">
                <div className="h-2 rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400" style={{ width: `${Math.min(100, Math.round((goal.current / goal.target) * 100))}%` }} />
              </div>
              <div className="mt-3 flex items-center justify-between text-sm text-slate-400">
                <span>{currencyFormatter(goal.current, state.settings.currency)} / {currencyFormatter(goal.target, state.settings.currency)}</span>
                <div className="flex items-center gap-3">
                  <button className="text-cyan-300" onClick={() => editGoal(goal)}>Editar</button>
                  <button className="text-rose-300" onClick={() => onDeleteGoal(goal.id)}><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function PlanejamentoPage({ state, onUpdatePlanning }: { state: AppState; onUpdatePlanning: (planning: Planning) => void }) {
  const [form, setForm] = useState(state.planning)
  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-black/20 backdrop-blur">
        <h2 className="text-2xl font-semibold text-white">Planejamento financeiro</h2>
      </section>
      <form onSubmit={(event) => { event.preventDefault(); onUpdatePlanning(form) }} className="space-y-4 rounded-[24px] border border-white/10 bg-slate-900/70 p-6">
        <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" type="number" placeholder="Limite mensal" value={form.monthlyBudget} onChange={(event) => setForm({ ...form, monthlyBudget: Number(event.target.value) })} />
        <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" type="number" placeholder="Meta de economia" value={form.savingsGoal} onChange={(event) => setForm({ ...form, savingsGoal: Number(event.target.value) })} />
        <input className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" type="number" placeholder="Alerta ao ultrapassar (%)" value={form.alertThreshold} onChange={(event) => setForm({ ...form, alertThreshold: Number(event.target.value) })} />
        <button className="rounded-2xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-white" type="submit">Salvar planejamento</button>
      </form>
    </div>
  )
}

function ConfiguracoesPage({ state, onUpdateSettings }: { state: AppState; onUpdateSettings: (settings: Settings) => void }) {
  const [form, setForm] = useState(state.settings)
  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-black/20 backdrop-blur">
        <h2 className="text-2xl font-semibold text-white">Configurações</h2>
      </section>
      <form onSubmit={(event) => { event.preventDefault(); onUpdateSettings(form) }} className="space-y-4 rounded-[24px] border border-white/10 bg-slate-900/70 p-6">
        <select className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value })}>
          <option value="BRL">BRL</option>
          <option value="USD">USD</option>
        </select>
        <select className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" value={form.theme} onChange={(event) => setForm({ ...form, theme: event.target.value })}>
          <option value="Escuro">Escuro</option>
          <option value="Claro">Claro</option>
        </select>
        <select className="w-full rounded-2xl border border-white/10 bg-slate-800 px-3 py-2 text-sm text-white" value={form.language} onChange={(event) => setForm({ ...form, language: event.target.value })}>
          <option value="Português">Português</option>
          <option value="English">English</option>
        </select>
        <button className="rounded-2xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-white" type="submit">Salvar configurações</button>
      </form>
    </div>
  )
}

function AuthScreen({ onLogin, error, loading }: { onLogin: (login: string, password: string) => void; error: string | null; loading: boolean }) {
  const mode = 'login'
  const setMode = (_value: unknown) => undefined
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    onLogin(login, password)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-transparent px-4 py-8">
      <div className="w-full max-w-md rounded-[32px] border border-white/15 bg-slate-900/80 p-6 shadow-[0_24px_90px_rgba(0,0,0,0.4)] backdrop-blur-2xl">
        <div className="mb-6 text-center">
          <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Nova Finance</p>
          <h1 className="mt-2 text-2xl font-semibold text-white">Entrar na sua conta</h1>
          <p className="mt-2 text-sm text-slate-400">Cada conta mantém seus próprios gastos, metas e cartões.</p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <input className="w-full rounded-2xl border border-white/10 bg-slate-800/80 px-3 py-2 text-sm text-white" autoComplete="username" placeholder="Login" value={login} onChange={(event) => setLogin(event.target.value)} />
          <input className="w-full rounded-2xl border border-white/10 bg-slate-800/80 px-3 py-2 text-sm text-white" type="password" placeholder="Senha" value={password} onChange={(event) => setPassword(event.target.value)} />
          {error ? <p className="text-sm text-rose-300">{error}</p> : null}
          <button disabled={loading} className="w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60" type="submit">
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <button className="hidden" type="button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'Ainda não tem conta? Cadastre-se' : 'Já possui conta? Entre'}
        </button>

        <div className="mt-5 rounded-2xl border border-white/10 bg-slate-800/60 p-3 text-xs text-slate-400">
          Conta demo disponível: demo@nova.finance / demo1234
        </div>
      </div>
    </div>
  )
}

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [state, setState] = useState<AppState>(() => createInitialState())
  const [auth, setAuth] = useState<AuthStore>({ users: [], currentUserId: null })
  const [authError, setAuthError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const currentUserName = session?.user.email?.split('@')[0] ?? ''
  void auth

  const updateCurrentFinanceState = (updater: (current: AppState) => AppState) => {
    setState((current) => {
      const next = updater(current)
      if (session) saveFinanceState(session.user.id, next, session.access_token).catch(() => setAuthError('Não foi possível salvar os dados online.'))
      return next
    })
  }

  const legacyLogin = (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail || !password) {
      setAuthError('Preencha e-mail e senha para entrar.')
      return
    }

    setAuth((current) => {
      const existingUser = current.users.find((user) => user.email === normalizedEmail)
      if (!existingUser || existingUser.passwordHash !== hashPassword(password)) {
        setAuthError('E-mail ou senha inválidos.')
        return current
      }

      setAuthError(null)
      return { ...current, currentUserId: existingUser.id }
    })
  }

  const register = (name: string, email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase()
    if (!name.trim() || !normalizedEmail || !password) {
      setAuthError('Preencha todos os campos para criar uma conta.')
      return
    }

    setAuth((current) => {
      if (current.users.some((user) => user.email === normalizedEmail)) {
        setAuthError('Este e-mail já está em uso.')
        return current
      }

      const newUser = createUserProfile(name.trim(), normalizedEmail, password, createInitialState())
      setAuthError(null)
      return { users: [...current.users, newUser], currentUserId: newUser.id }
    })
  }

  // Referências de compatibilidade para instalações que ainda possuam o estado antigo.
  void legacyLogin
  void register

  const login = async (loginName: string, password: string) => {
    if (!loginName.trim() || !password) {
      setAuthError('Preencha login e senha para entrar.')
      return
    }
    if (!isSupabaseConfigured()) {
      setAuthError('Configure o Supabase antes de entrar. Veja o README.')
      return
    }
    setLoading(true)
    try {
      const nextSession = await signIn(loginName, password)
      const savedState = await getFinanceState(nextSession.user.id, nextSession.access_token)
      setSession(nextSession)
      setState((savedState as AppState | null) ?? createInitialState())
      setAuthError(null)
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Login ou senha inválidos.')
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    setSession(null)
    setState(createInitialState())
    setAuth((current) => ({ ...current, currentUserId: null }))
    setAuthError(null)
  }

  const addIncome = (income: Omit<Income, 'id'>) => {
    updateCurrentFinanceState((current) => ({ ...current, incomes: [...current.incomes, { id: crypto.randomUUID(), ...income }] }))
  }

  const updateIncome = (income: Income) => {
    updateCurrentFinanceState((current) => ({ ...current, incomes: current.incomes.map((item) => (item.id === income.id ? income : item)) }))
  }

  const deleteIncome = (id: string) => {
    updateCurrentFinanceState((current) => ({ ...current, incomes: current.incomes.filter((item) => item.id !== id) }))
  }

  const addExpense = (expense: Omit<Expense, 'id'>) => {
    updateCurrentFinanceState((current) => ({ ...current, expenses: [...current.expenses, { id: crypto.randomUUID(), ...expense }] }))
  }

  const updateExpense = (expense: Expense) => {
    updateCurrentFinanceState((current) => ({ ...current, expenses: current.expenses.map((item) => (item.id === expense.id ? expense : item)) }))
  }

  const deleteExpense = (id: string) => {
    updateCurrentFinanceState((current) => ({ ...current, expenses: current.expenses.filter((item) => item.id !== id) }))
  }

  const addCategory = (category: Omit<Category, 'id'>) => {
    updateCurrentFinanceState((current) => ({ ...current, categories: [...current.categories, { id: crypto.randomUUID(), ...category }] }))
  }

  const updateCategory = (category: Category) => {
    updateCurrentFinanceState((current) => ({ ...current, categories: current.categories.map((item) => (item.id === category.id ? category : item)) }))
  }

  const deleteCategory = (id: string) => {
    updateCurrentFinanceState((current) => ({ ...current, categories: current.categories.filter((item) => item.id !== id) }))
  }

  const addCard = (card: Omit<CardItem, 'id'>) => {
    updateCurrentFinanceState((current) => ({ ...current, cards: [...current.cards, { id: crypto.randomUUID(), ...card }] }))
  }

  const updateCard = (card: CardItem) => {
    updateCurrentFinanceState((current) => ({ ...current, cards: current.cards.map((item) => (item.id === card.id ? card : item)) }))
  }

  const deleteCard = (id: string) => {
    updateCurrentFinanceState((current) => ({ ...current, cards: current.cards.filter((item) => item.id !== id) }))
  }

  const addAccount = (account: Omit<Account, 'id'>) => {
    updateCurrentFinanceState((current) => ({ ...current, accounts: [...current.accounts, { id: crypto.randomUUID(), ...account }] }))
  }

  const updateAccount = (account: Account) => {
    updateCurrentFinanceState((current) => ({ ...current, accounts: current.accounts.map((item) => (item.id === account.id ? account : item)) }))
  }

  const deleteAccount = (id: string) => {
    updateCurrentFinanceState((current) => ({ ...current, accounts: current.accounts.filter((item) => item.id !== id) }))
  }

  const addGoal = (goal: Omit<Goal, 'id'>) => {
    updateCurrentFinanceState((current) => ({ ...current, goals: [...current.goals, { id: crypto.randomUUID(), ...goal }] }))
  }

  const updateGoal = (goal: Goal) => {
    updateCurrentFinanceState((current) => ({ ...current, goals: current.goals.map((item) => (item.id === goal.id ? goal : item)) }))
  }

  const deleteGoal = (id: string) => {
    updateCurrentFinanceState((current) => ({ ...current, goals: current.goals.filter((item) => item.id !== id) }))
  }

  const updatePlanning = (planning: Planning) => {
    updateCurrentFinanceState((current) => ({ ...current, planning }))
  }

  const updateSettings = (settings: Settings) => {
    updateCurrentFinanceState((current) => ({ ...current, settings }))
  }

  if (!session) {
    return <AuthScreen onLogin={login} error={authError} loading={loading} />
  }

  return (
    <div className="min-h-screen bg-transparent text-slate-100">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 lg:flex-row lg:px-6">
        <aside className="w-full rounded-[30px] border border-cyan-400/20 bg-slate-900/70 p-4 shadow-[0_20px_80px_rgba(0,0,0,0.35)] backdrop-blur-xl lg:w-72">
          <div className="mb-6 rounded-[24px] border border-white/10 bg-gradient-to-br from-cyan-500/15 via-slate-900/70 to-violet-500/10 p-4">
            <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Nova Finance</p>
            <h2 className="mt-2 text-xl font-semibold text-white">Gestão financeira</h2>
            <p className="mt-2 text-sm text-slate-400">Sua rotina financeira, com visual moderno e simples.</p>
            <p className="mt-3 text-sm text-slate-300">Olá, {currentUserName}</p>
          </div>
          <nav className="space-y-1">
            {navItems.map(({ label, href, icon: Icon }) => (
              <NavLink
                key={label}
                to={href}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-2xl px-3 py-3 text-sm transition-all duration-300 ${
                    isActive ? 'bg-gradient-to-r from-cyan-500/20 to-violet-500/20 text-cyan-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]' : 'text-slate-300 hover:-translate-y-0.5 hover:bg-white/8 hover:text-white'
                  }`
                }
              >
                <Icon size={18} />
                {label}
              </NavLink>
            ))}
          </nav>
          <button className="mt-4 w-full rounded-2xl border border-white/10 bg-slate-800/70 px-3 py-2 text-sm text-slate-200" type="button" onClick={logout}>
            Sair da conta
          </button>
        </aside>

        <main className="flex-1">
          <Routes>
            <Route path="/" element={<DashboardPage state={state} />} />
            <Route path="/receitas" element={<ReceitasPage state={state} onAddIncome={addIncome} onDeleteIncome={deleteIncome} onUpdateIncome={updateIncome} />} />
            <Route path="/gastos" element={<GastosPage state={state} onAddExpense={addExpense} onDeleteExpense={deleteExpense} onUpdateExpense={updateExpense} />} />
            <Route path="/cartoes" element={<CartoesPage state={state} onAddCard={addCard} onDeleteCard={deleteCard} onUpdateCard={updateCard} />} />
            <Route path="/contas" element={<ContasPage state={state} onAddAccount={addAccount} onDeleteAccount={deleteAccount} onUpdateAccount={updateAccount} />} />
            <Route path="/categorias" element={<CategoriasPage state={state} onAddCategory={addCategory} onDeleteCategory={deleteCategory} onUpdateCategory={updateCategory} />} />
            <Route path="/metas" element={<MetasPage state={state} onAddGoal={addGoal} onDeleteGoal={deleteGoal} onUpdateGoal={updateGoal} />} />
            <Route path="/planejamento" element={<PlanejamentoPage state={state} onUpdatePlanning={updatePlanning} />} />
            <Route path="/configuracoes" element={<ConfiguracoesPage state={state} onUpdateSettings={updateSettings} />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

export default App
