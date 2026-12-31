const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { chromium, expect } = require('@playwright/test')
const bcrypt = require('bcrypt')
const { start } = require('./harness')
const root = path.resolve(__dirname, '..')
const evidence = path.join(root, 'test-results')
test('Production App Router browser journeys', { timeout: 200000 }, async (t) => {
  const { origin, mail, User, Category, Product, uploads, Order, Coupen } = await start(t)
  fs.mkdirSync(evidence, { recursive: true })
  const password = 'GarageTest123'
  await User.create({
    name: 'Manager',
    email: 'manager@example.invalid',
    isAdmin: true,
    password: await bcrypt.hash(password, 4),
  })
  const category = await Category.create({ name: 'Grand touring', description: 'Supercars' })
  const source = path.join(root, 'public/uploads/re-image')
  const images = fs
    .readdirSync(source)
    .filter((name) => name.endsWith('.png'))
    .slice(0, 8)
  for (const image of images) fs.copyFileSync(path.join(source, image), path.join(uploads, image))
  for (const [i, productName] of ['Amber Road', 'Night Circuit', 'Carbon Line', 'Apex Run'].entries()) {
    await Product.create({
      productName,
      description: 'Gallery print',
      salePrice: 1000,
      regularPrice: 1200,
      category: category.id,
      productImage: images.slice(i * 2, i * 2 + 2),
      quantity: 10,
    })
  }
  // Use a new width-independent URL so an old optimizer cache cannot hide broken upload routing.
  const image = await fetch(origin + '/uploads/re-image/' + images[0])
  assert.equal(image.status, 200)
  assert.match(image.headers.get('content-type'), /^image\//)
  const sourceUrl = encodeURIComponent('/uploads/re-image/' + images[0] + '?check=' + Date.now())
  const optimized = await fetch(origin + '/_next/image?url=' + sourceUrl + '&w=640&q=75')
  assert.equal(optimized.status, 200)
  assert.match(optimized.headers.get('content-type'), /^image\//)
  const terms = { offerPrice: 100, minimumPrice: 500, UsageLimit: 4 }
  await Coupen.create([
    { ...terms, name: 'DRIVE', expireOn: new Date(Date.now() + 86400000) },
    { ...terms, name: 'OLD', expireOn: new Date(0) },
  ])
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', headless: true })
  try {
    for (const width of [1440, 820, 390])
      await t.test('Signup to confirmation and administration at ' + width, async () => {
        const email = 'driver' + width + '@example.invalid'
        const ctx = await browser.newContext({
          baseURL: origin,
          viewport: { width, height: 900 },
          isMobile: width < 500,
          hasTouch: width < 500,
          reducedMotion: 'reduce',
        })
        const page = await ctx.newPage()
        page.setDefaultTimeout(10000)
        const faults = []
        page.on('console', (m) => {
          if (m.type() === 'error')
            process.stderr.write(
              'Chrome ' + new URL(page.url()).pathname + ' ' + m.text().slice(0, 240) + '\n',
            )
        })
        page.on('pageerror', (err) => faults.push(err.message.slice(0, 160)))
        page.on('response', (res) => {
          if (res.status() >= 400) faults.push(res.status() + ' ' + new URL(res.url()).pathname)
        })
        page.on('dialog', (dialog) => {
          faults.push('Unexpected browser dialog')
          return dialog.dismiss()
        })
        const button = (name) => page.getByRole('button', { name, exact: true })
        const link = (name) => page.getByRole('link', { name, exact: true })
        const fill = async (fields) => {
          for (const [name, value] of Object.entries(fields))
            await page.locator('form [name="' + name + '"]').fill(value)
        }
        async function proof(name) {
          await page.waitForLoadState('load')
          await expect(page.locator('main')).toBeVisible()
          await page.waitForFunction(() =>
            Array.from(document.images)
              .filter((i) => i.getBoundingClientRect().top < innerHeight)
              .every((i) => i.complete),
          )
          await page.evaluate(() => document.fonts.ready)
          await page.screenshot({ path: path.join(evidence, width + '-' + name + '.png') })
          assert.ok(
            await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
            name + ' horizontal overflow',
          )
        }
        try {
          await page.goto('/')
          await expect(page.locator('.print')).toHaveCount(4)
          await proof('home')
          await page.keyboard.press('Tab')
          await expect(link('Skip to content')).toBeFocused()
          await page.keyboard.press('Enter')
          await page.waitForURL('**/#content')
          assert.equal(
            await page.locator('.car').evaluate((el) => getComputedStyle(el).animationName),
            'none',
          )
          await expect(page.getByRole('heading', { name: 'Featured prints' })).toBeVisible()
          await expect(page.locator('a[href="/about"]')).toHaveCount(0)
          for (const [control, number] of [
            ['Next slide', 2],
            ['Next slide', 3],
            ['Next slide', 1],
            ['Previous slide', 3],
            ['Next slide', 1],
          ]) {
            await button(control).click()
            const banner = page.locator('.car img')
            await expect(banner).toHaveAttribute('src', '/assets/imgs/banner/banner-' + number + '.webp')
            await banner.evaluate((img) => img.decode())
            assert.equal(await banner.evaluate((img) => img.naturalWidth), 1920)
          }
          await page.goto('/signup')
          await fill({ name: 'Test Driver', email, phone: '9000000001', password, cPassword: password })
          await button('Create account').click()
          await expect(page.locator('[name=otp]')).toBeVisible()
          assert.equal(mail.at(-1).to, email)
          await fill({ otp: mail.at(-1).text.match(/\d{6}/)[0] })
          await button('Verify').click()
          await page.waitForURL('**/login')
          await fill({ email, password })
          await button('Sign in').click()
          await page.waitForURL(origin + '/')
          await page.goto('/userProfile/coupons')
          await expect(page.locator('article code')).toHaveText('DRIVE')
          await expect(page.locator('article time')).toContainText('IST')
          await expect(page.locator('article')).toContainText('500')
          await proof('coupons')
          await button('Copy').click()
          await expect(button('Copied')).toBeVisible()
          await link('Expired (1)').click()
          await expect(page.locator('article code')).toHaveText('OLD')
          await link('Used (0)').click()
          await expect(page.getByText('You haven’t redeemed any coupons yet.')).toBeVisible()
          await page.goto('/')
          const initialDocument = await page.evaluate(() => performance.timeOrigin)
          await link('Explore gallery').click()
          await page.waitForURL('**/shoppingPage')
          assert.equal(await page.evaluate(() => performance.timeOrigin), initialDocument)
          await fill({ query: 'Amber Road' })
          await button('Search').click()
          await expect(page.locator('.print')).toHaveCount(1)
          await page.locator('.print a').first().click()
          await expect(page.locator('h1')).toHaveText('Amber Road')
          await proof('detail')
          const buy = page.locator('main section .purchase').first()
          await buy.getByRole('button', { name: 'Add to wishlist' }).click()
          await expect(link('Wishlist 1')).toBeVisible()
          await buy.getByRole('button', { name: 'Remove from wishlist' }).click()
          await expect(link('Wishlist 0')).toBeVisible()
          await page.getByText('Add to cart', { exact: true }).click()
          await expect(page.getByText('Added to cart', { exact: true })).toBeVisible()
          await expect(link('Cart 1')).toBeVisible()
          await link('View cart →').click()
          const remove = button('Remove')
          await remove.click()
          const modal = page.getByRole('alertdialog')
          await expect(modal).toBeVisible()
          await proof('confirm')
          await expect(button('Cancel')).toBeFocused()
          await page.keyboard.press('Escape')
          await expect(modal).toBeHidden()
          await expect(remove).toBeFocused()
          await link('Checkout').click()
          await expect(page.locator('h1')).toHaveText('Checkout')
          await link('Add address').click()
          await fill({
            name: 'Test Driver',
            city: 'Kochi',
            state: 'Kerala',
            landMark: 'Park',
            phone: '9000000000',
            altPhone: '9000000001',
            pincode: '682001',
          })
          await button('Save address').click()
          await expect(page.locator('h1')).toHaveText('Checkout')
          const offer = page.getByRole('button', { name: /DRIVE/ })
          await offer.click()
          await expect(page.getByLabel('Coupon code')).toHaveValue('DRIVE')
          await button('Apply').click()
          await expect(button('Remove')).toBeVisible()
          await button('Remove').click()
          await offer.click()
          await button('Apply').click()
          await expect(button('Remove')).toBeVisible()
          await proof('checkout')
          await button('Place order').click()
          await expect(page.locator('h1')).toHaveText('Order confirmed')
          await link('View orders').click()
          await expect(page.locator('#orders')).toBeVisible()
          await proof('history')
          const sections = page.getByRole('navigation', { name: 'Account sections' })
          for (const [label, route] of [
            ['User details', '/userProfile'],
            ['Addresses', '/userProfile/addresses'],
            ['Wallet', '/wallet'],
            ['My Coupons', '/userProfile/coupons'],
            ['Referrals', '/userProfile/referrals'],
            ['Orders', '/userProfile/orders'],
          ]) {
            await sections.getByRole('link', { name: label, exact: true }).click()
            await page.waitForURL(origin + route)
            await expect(sections.getByRole('link', { name: label, exact: true })).toHaveAttribute(
              'aria-current',
              'page',
            )
            if (label === 'User details')
              await expect(page.locator('input[type=email]')).toHaveValue(email)
            if (label === 'Addresses') await expect(link('Edit address')).toBeVisible()
            if (label === 'Wallet') await expect(button('Add funds with Razorpay')).toBeVisible()
            if (label === 'My Coupons') {
              await expect(link('Available (0)')).toBeVisible()
              await link('Used (1)').click()
              await expect(page.locator('article code')).toHaveText('DRIVE')
              await expect(button('Copy')).toHaveCount(0)
            }
            if (label === 'Referrals') {
              await button('Generate referral code').click()
              await expect(button('Copy')).toBeVisible()
            }
            await proof('account-' + label.replace(' ', '-'))
          }
          await link('View order').click()
          const [download] = await Promise.all([
            page.waitForEvent('download'),
            button('Download invoice').click(),
          ])
          assert.equal(download.suggestedFilename(), 'Invoice.pdf')
          assert.equal(await download.failure(), null)
          const id = (await Order.findOne({ userId: (await User.findOne({ email })).id })).orderId
          await page.goto('/admin/login')
          await fill({ email: 'manager@example.invalid', password })
          await button('Admin sign in').click()
          await expect(page.locator('h1')).toHaveText('Overview')
          await proof('admin')
          await page.goto('/admin/orderList')
          await fill({ search: id })
          await button('Search').click()
          await page.waitForURL((url) => url.searchParams.get('search') === id)
          await expect(link('Edit status')).toHaveCount(1)
          await link('Edit status').click()
          await page.locator('select[name=status]').selectOption('Confirmed')
          await button('Update').click()
          await page.waitForURL('**/admin/orderList')
          assert.equal((await Order.findOne({ orderId: id })).orderStatus, 'Confirmed')
          await page.goto('/admin/category')
          await fill({ name: 'Group ' + width, description: 'Sample description' })
          await button('Add category').click()
          await expect(page.getByText('Group ' + width, { exact: true })).toBeVisible()
          const categoryRow = page.locator('article').filter({ hasText: 'Group ' + width })
          await categoryRow.getByRole('button', { name: 'Unlist', exact: true }).click()
          await button('Continue').click()
          await expect(categoryRow.getByRole('button', { name: 'List', exact: true })).toBeVisible()
          assert.equal((await Category.findOne({ name: 'Group ' + width })).isListed, false)
          if (width === 1440) {
            for (const route of [
              '/admin/saleReport',
              '/admin/users',
              '/admin/products',
              '/admin/addProducts',
              '/admin/coupon',
              '/admin/Referals',
              '/admin/editCategory?id=' + category.id,
              '/admin/editProduct?id=' + (await Product.findOne()).id,
            ]) {
              const response = await page.goto(route)
              assert.equal(response.status(), 200, route)
              await expect(page.locator('main h1')).toBeVisible()
              await proof(route.split('?')[0].split('/').pop())
            }
          }
          await button('Sign out').click()
          await page.waitForURL('**/admin/login')
          assert.deepEqual(faults, [])
        } catch (error) {
          await page.screenshot({ path: path.join(evidence, width + '-failure.png') }).catch(() => {})
          process.stderr.write(
            'Browser at ' + new URL(page.url()).pathname + ' ' + JSON.stringify(faults) + '\\n',
          )
          throw error
        } finally {
          await ctx.close()
        }
      })
  } finally {
    await browser.close()
  }
})
