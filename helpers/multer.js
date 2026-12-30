const multer = require('multer')
const sharp = require('sharp')
const path = require('node:path')
const fs = require('node:fs/promises')
const { randomUUID } = require('node:crypto')
const directory = path.resolve('public/uploads/re-image')
const parse = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 4, fields: 20 },
}).array('images', 4)
module.exports = (req, res, next) =>
  parse(req, res, async (error) => {
    if (error) return res.status(400).json({ message: 'Choose up to four images under 8 MB each' })
    try {
      if (Object.values(req.body).some((x) => typeof x !== 'string')) throw Error()
      const { productName, description, regularPrice, salePrice, quantity, category } = req.body
      if (
        !productName?.trim() ||
        !description?.trim() ||
        !category ||
        !/^\d+$/.test(quantity) ||
        !Number.isSafeInteger(+quantity) ||
        ![regularPrice, salePrice].every((p) => /^\d+(\.\d{1,2})?$/.test(p)) ||
        +salePrice > +regularPrice ||
        (!req.params.id && !req.files.length)
      )
        return res
          .status(400)
          .json({ message: 'Check the product name, category, stock, price and image' })
      await fs.mkdir(path.join(directory, 'resized'), { recursive: true })
      const files = []
      for (const file of req.files || []) {
        const image = sharp(file.buffer, { limitInputPixels: 24000000 })
        if (!['jpeg', 'png', 'webp'].includes((await image.metadata()).format)) throw Error()
        files.push({ filename: randomUUID() + '.png', data: await image.rotate().png().toBuffer() })
      }
      for (const file of files) {
        file.path = path.join(directory, 'resized', file.filename)
        await fs.writeFile(file.path, file.data, { flag: 'wx' })
        if (req.params.id)
          await sharp(file.data).resize(440, 440).toFile(path.join(directory, file.filename))
      }
      req.files = files
      next()
    } catch {
      res.status(400).json({ message: 'Choose a valid JPG, PNG or WebP file' })
    }
  })
