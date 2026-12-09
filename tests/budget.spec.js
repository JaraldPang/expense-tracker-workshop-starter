import { test, expect } from '@playwright/test'

const BUDGET_ERROR = 'Enter a budget from $0.01 to $1000000.00, with at most two decimal places.'

const budgetSection = (page) => page.getByRole('region', { name: 'Monthly budget', exact: true })
const totalForm = (page) =>
  budgetSection(page).getByRole('form', {
    name: 'Total budget form',
    exact: true,
  })
const categoryForm = (page) =>
  budgetSection(page).getByRole('form', {
    name: 'Category budget form',
    exact: true,
  })
const categoryList = (page) =>
  budgetSection(page).getByRole('list', {
    name: 'Category budgets',
    exact: true,
  })
const budgetError = (page) => budgetSection(page).getByRole('alert')

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-15T12:00:00Z') })
})

test('with no total budget, the card explains how to set one', async ({ page }) => {
  await page.goto('/')
  await expect(
    budgetSection(page).getByText('No total budget set. Enter an amount below and choose Save total to set one.', {
      exact: true,
    }),
  ).toBeVisible()
})

test('setting, changing and clearing the total budget', async ({ page }) => {
  await page.goto('/')
  const form = totalForm(page)

  await form.getByLabel('Total budget (USD)', { exact: true }).fill('1000')
  await form.getByRole('button', { name: 'Save total', exact: true }).click()
  await expect(budgetSection(page).locator('.budget-total')).toHaveText('Total budget: $1000.00')

  await form.getByLabel('Total budget (USD)', { exact: true }).fill('1200')
  await form.getByRole('button', { name: 'Save total', exact: true }).click()
  await expect(budgetSection(page).locator('.budget-total')).toHaveText('Total budget: $1200.00')

  await form.getByRole('button', { name: 'Clear total', exact: true }).click()
  await expect(budgetSection(page).getByText('No total budget set.', { exact: false })).toBeVisible()
})

test('boundary total budgets of 0.01 and 1000000 are accepted', async ({ page }) => {
  await page.goto('/')
  const form = totalForm(page)
  await form.getByLabel('Total budget (USD)', { exact: true }).fill('0.01')
  await form.getByRole('button', { name: 'Save total', exact: true }).click()
  await expect(budgetSection(page).locator('.budget-total')).toHaveText('Total budget: $0.01')

  await form.getByLabel('Total budget (USD)', { exact: true }).fill('1000000')
  await form.getByRole('button', { name: 'Save total', exact: true }).click()
  await expect(budgetSection(page).locator('.budget-total')).toHaveText('Total budget: $1000000.00')
  await expect(budgetError(page)).toHaveCount(0)
})

test('invalid total budgets are rejected with the budget message and the existing budget is kept', async ({ page }) => {
  await page.goto('/')
  const form = totalForm(page)
  await form.getByLabel('Total budget (USD)', { exact: true }).fill('1000')
  await form.getByRole('button', { name: 'Save total', exact: true }).click()

  for (const amount of ['', '0', '-1', '1.001', '1000000.01']) {
    await form.getByLabel('Total budget (USD)', { exact: true }).fill(amount)
    await expect(budgetError(page)).toHaveCount(0)
    await form.getByRole('button', { name: 'Save total', exact: true }).click()
    await expect(budgetError(page)).toHaveText(BUDGET_ERROR)
    await expect(budgetSection(page).locator('.budget-total')).toHaveText('Total budget: $1000.00')
  }
})

test('setting, changing and removing a category budget', async ({ page }) => {
  await page.goto('/')
  const form = categoryForm(page)

  await form.getByRole('combobox', { name: 'Budget category', exact: true }).selectOption('food')
  await form.getByLabel('Category budget (USD)', { exact: true }).fill('200')
  await form.getByRole('button', { name: 'Set category budget', exact: true }).click()
  await expect(categoryList(page).getByRole('listitem')).toContainText('food: $200.00')

  await form.getByRole('combobox', { name: 'Budget category', exact: true }).selectOption('food')
  await form.getByLabel('Category budget (USD)', { exact: true }).fill('300')
  await form.getByRole('button', { name: 'Set category budget', exact: true }).click()
  await expect(categoryList(page).getByRole('listitem')).toContainText('food: $300.00')

  await categoryList(page).getByRole('button', { name: 'Remove food budget', exact: true }).click()
  await expect(budgetSection(page).getByText('No category budgets set.', { exact: false })).toBeVisible()
})

test('salary cannot be given a budget', async ({ page }) => {
  await page.goto('/')
  const options = await categoryForm(page)
    .getByRole('combobox', { name: 'Budget category', exact: true })
    .locator('option')
    .allTextContents()
  expect(options).toEqual(['food', 'housing', 'utilities', 'transport', 'entertainment', 'other'])
})

test('total and category budgets are independent', async ({ page }) => {
  await page.goto('/')
  await totalForm(page).getByLabel('Total budget (USD)', { exact: true }).fill('100')
  await totalForm(page).getByRole('button', { name: 'Save total', exact: true }).click()
  await categoryForm(page).getByRole('combobox', { name: 'Budget category', exact: true }).selectOption('housing')
  await categoryForm(page).getByLabel('Category budget (USD)', { exact: true }).fill('900')
  await categoryForm(page).getByRole('button', { name: 'Set category budget', exact: true }).click()
  await expect(budgetSection(page).locator('.budget-total')).toHaveText('Total budget: $100.00')
  await expect(categoryList(page).getByRole('listitem')).toContainText('housing: $900.00')
})

test('invalid category budgets are rejected with the budget message', async ({ page }) => {
  await page.goto('/')
  const form = categoryForm(page)
  await form.getByRole('combobox', { name: 'Budget category', exact: true }).selectOption('food')
  for (const amount of ['', '0', '-5', '1.001', '1000000.01']) {
    await form.getByLabel('Category budget (USD)', { exact: true }).fill(amount)
    await expect(budgetError(page)).toHaveCount(0)
    await form.getByRole('button', { name: 'Set category budget', exact: true }).click()
    await expect(budgetError(page)).toHaveText(BUDGET_ERROR)
    await expect(budgetSection(page).getByText('No category budgets set.', { exact: false })).toBeVisible()
  }
})

test('budgets leave Income, Expenses and Balance unchanged, and reload resets them', async ({ page }) => {
  await page.goto('/')
  await totalForm(page).getByLabel('Total budget (USD)', { exact: true }).fill('1000')
  await totalForm(page).getByRole('button', { name: 'Save total', exact: true }).click()
  await categoryForm(page).getByRole('combobox', { name: 'Budget category', exact: true }).selectOption('food')
  await categoryForm(page).getByLabel('Category budget (USD)', { exact: true }).fill('200')
  await categoryForm(page).getByRole('button', { name: 'Set category budget', exact: true }).click()
  await expect(page.locator('.summary-card .income-amount')).toHaveText('$5800.00')
  await expect(page.locator('.summary-card .expense-amount')).toHaveText('$1545.00')
  await expect(page.locator('.balance-amount')).toHaveText('$4255.00')

  await page.reload()
  await expect(budgetSection(page).getByText('No total budget set.', { exact: false })).toBeVisible()
  await expect(budgetSection(page).getByText('No category budgets set.', { exact: false })).toBeVisible()
})
