const Category = require("../../models/categorySchema");
const STATUS_CODE = require("../../constants/statuscode");
const MESSAGES = require("../../constants/messages");


const categoryInfo = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = 10
        const skip = (page - 1) * limit

        const categoryData = await Category.find({})
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const totalCategories = await Category.countDocuments();
        const totalPages = Math.ceil(totalCategories / limit);

        res.page("category", {
            cat: categoryData,
            currentPage: page,
            totalPages: totalPages,
            totalCategories: totalCategories
        });
    } catch (error) {
        console.error(error);
        res.redirect("/admin/pageError");
    }
}


const addCategory = async (req, res) => {
    const { name, description } = req.body;
    try {
        const existingCategory = await Category.findOne({ name: { $regex: RegExp.escape(name), $options: "i" } });

        if (existingCategory) {
            return res.status(STATUS_CODE.BAD_REQUEST).json({ error: MESSAGES.CATEGORY_ALREADY_EXISTS });
        }

        const newCategory = new Category({
            name,
            description,
        });
        await newCategory.save();

        return res.json({ message: MESSAGES.CATEGORY_ADDED_SUCCESS });
    } catch (error) {
        console.error("Error adding category:", error);
        return res.status(STATUS_CODE.INTERNAL_SERVER_ERROR).json({ error: MESSAGES.INTERNAL_SERVER_ERROR });
    }
};

const listCategory = async (req, res) => {
    try {
        let id = req.body.id;

        await Category.updateOne({ _id: id }, { $set: { isListed: true } });
        res.json({success:true})
    } catch (error) {
        res.redirect("/admin/pageError")
    }
}

const unlistCategory = async (req, res) => {
    try {
        let id = req.body.id;

        await Category.updateOne({ _id: id }, { $set: { isListed: false } });
        res.json({success:true})
    } catch (error) {
        res.redirect("/admin/pageError")
    }
}


const editCategory = async (req, res) => {
    try {
        const id = req.query.id;
        const category = await Category.findOne({ _id: id })
        res.page("edit-category", { category: category })
    } catch (error) {
        res.redirect("/admin/pageError")
    }
}

const updateCategory = async (req, res) => {
    try {

        const id = req.params.id;
        const { categoryName, description } = req.body;
        const existingCategory = await Category.findOne({
            name: {$regex: RegExp.escape(categoryName),$options: "i"},
            _id: { $ne: id } // Exclude the current category 
        });

        // checking existing name 
        if (existingCategory) {
            return res.status(STATUS_CODE.BAD_REQUEST).json({ error: MESSAGES.CATEGORY_ALREADY_EXISTS })
        }

        //update category
        const updateCategory = await Category.findByIdAndUpdate(id, {
            name: categoryName,
            description: description
        },
            { new: true }); // return updation immediately

        if (updateCategory) {
            res.status(STATUS_CODE.OK).json({ message: MESSAGES.CATEGORY_UPDATED_SUCCESS });
            //res.redirect("/admin/category")
        } else {
            res.status(STATUS_CODE.BAD_REQUEST).json({ error: "Category Not found" })
        }

    } catch (error) {
        console.error("Error updating category:", error);
        res.status(STATUS_CODE.INTERNAL_SERVER_ERROR).json({ error: MESSAGES.INTERNAL_SERVER_ERROR })

    }
}


const addOffer = async (req, res) => {
    try {
        const { categoryId, amount } = req.body;
        if (!(Number(amount)>0 && Number(amount)<=100)) return res.status(400).send('Enter a discount up to 100%')


        const category = await Category.findById(categoryId);


        category.categoryOffer = amount;
        await category.save();

        res.status(STATUS_CODE.OK).send(MESSAGES.CATEGORY_OFFER_ADDED_SUCCESS)

    } catch (error) {
        console.error("Error in adding cat offer", error);
        res.status(STATUS_CODE.INTERNAL_SERVER_ERROR).send(MESSAGES.ERROR_ADDING_CATEGORY_OFFER)
    }
}


const editOffer = async (req, res) => {
    try {
        const { categoryId, amount } = req.body;
        if (!(Number(amount)>0 && Number(amount)<=100)) return res.status(400).send('Enter a discount up to 100%')


        const category = await Category.findById(categoryId);


        category.categoryOffer = amount;
        await category.save();

        res.status(STATUS_CODE.OK).send(MESSAGES.CATEGORY_OFFER_UPDATED_SUCCESS)


    } catch (error) {
        console.error("Error in updating cat offer");
        res.status(STATUS_CODE.INTERNAL_SERVER_ERROR).send(MESSAGES.ERROR_UPDATING_CATEGORY_OFFER)
    }
}


const removeOffer = async (req, res) => {
    try {
        const category = await Category.findByIdAndUpdate(
            req.params.categoryId,
            { categoryOffer: 0 },
            { new: true }
        );
        if (!category) {
            return res.status(STATUS_CODE.NOT_FOUND).json({ success: false, message: "Category not found" });
        }
        res.json({ success: true });
    } catch (error) {
        console.error("Error in removing category offer", error);
        res.status(STATUS_CODE.INTERNAL_SERVER_ERROR).json({ success: false, message: MESSAGES.SERVER_ERROR_ALT })
    }
}



module.exports = {
    categoryInfo,
    addCategory,
    listCategory,
    unlistCategory,
    editCategory,
    updateCategory,
    addOffer,
    editOffer,
    removeOffer
}