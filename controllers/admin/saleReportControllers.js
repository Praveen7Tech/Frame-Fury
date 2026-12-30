const writeExcelFile = require('write-excel-file/node').default
const PDFdocucument = require("pdfkit")
const Order = require("../../models/orderSchema")
const STATUS_CODE = require("../../constants/statuscode");
const MESSAGES = require("../../constants/messages");

const {sales,exportRows}=require('../../services/reports')
async function saleFilter(req,res){
    const r=await sales(req.query)
    res.json({orders:r.order,orderCount:r.saleCount,orderTotal:r.totalSale,overallDiscount:r.overallDiscount,
        couponDiscountTotal:r.couponDiscount,currentPage:r.currentPage,totalPages:r.totalPages})
}
async function saleFilterByDate(req,res){
    if(!req.query.startDate || !req.query.endDate) return res.status(400).json({message:MESSAGES.BOTH_DATES_REQUIRED})
    const r=await sales(req.query,true)
    res.json({orders:r.order,saleCount:r.saleCount,saleTotal:r.totalSale,productDiscount:r.overallDiscount,couponDiscount:r.couponDiscount})
}

const downloadReport = async (req, res) => {
    try {
        const { saleCount, totalSale, overallDiscount, couponDiscount, orders } = await exportRows(req.body);

        const rows = []
        rows.push(["Date", "Name", "Email", "Address", "Product Details", "Payment Method", "Coupon Discount", "Product Discount", "Sub Total", "Net total"]);

        // overall data report
        orders.forEach((order) => {
            rows.push([
                order.date,
                order.userName,
                order.userEmail,
                [order.landMark,order.city,order.state,order.pincode].join(', '),
                order.items.map(i=>i.productName+' x '+i.quantity).join(', '),
                order.paymentMethod,
                order.couponDiscount,
                order.productDiscount,
                order.subTotal,
                order.netTotal
            ])
        })

        // table datas
        rows.push([])
        rows.push(["Overal Sale Count", saleCount])
        rows.push(["Overall Order Amount", totalSale])
        rows.push(["Product Discount", overallDiscount])
        rows.push(["Coupon Discount", couponDiscount])

        // set a header response to trigger a file to download
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
        res.setHeader("Content-Disposition", "attachment; filename=Sales_Report.xlsx")

        //sent the work book to download
        res.end(await writeExcelFile(rows,{sheet:'Sales Report'}).toBuffer())
    } catch (error) {
        console.error("Error in Generating the Sale Report..", error);
        res.status(STATUS_CODE.INTERNAL_SERVER_ERROR).send(MESSAGES.ERROR_GENERATING_REPORT)
    }
}


const downloadPdfFormat = async (req, res) => {
    try {
        const { saleCount, totalSale, productDiscount, couponDiscount, orders } = await exportRows(req.body);

        const doc = new PDFdocucument({ size: 'A4', layout: 'landscape', margin: 50 }); // Portrait layout for better readability

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", "attachment; filename='Sales_Report.pdf'");

        doc.pipe(res);

        // Title and Summary
        doc.fontSize(18).text("Sales Report", { align: "center" }).moveDown();
        doc.fontSize(12)
            .text(`Total Sales Count : ${saleCount}`)
            .text(`Total Sale Amount : ${totalSale}`)
            .text(`Overall Product Discount : ${productDiscount}`)
            .text(`Overall Coupon Discount : ${couponDiscount}`)
            .moveDown();

        // Table Header Styling
        doc.fontSize(14).text("Order Summary", { underline: true, align: "left" }).moveDown();
        const tableTop = doc.y;
        const tableLeft = 50;
        const cellPadding = 5;
        const columnWidths = [20, 70, 60, 100, 120, 160, 50, 35, 35, 45, 45];
        const cellHeight = 45;

        // Render Table Headers
        const headers = [
            "No", "Date", "Name", "Email", "Address",
            "Product Details", "Payment Method", "Coupon",
            "Discount", "Subtotal", "Net Total"
        ];
        headers.forEach((header, index) => {
            doc.rect(
                tableLeft + columnWidths.slice(0, index).reduce((a, b) => a + b, 0),
                tableTop,
                columnWidths[index],
                cellHeight
            )
                .fillAndStroke("#f3f3f3", "#000")
                .fontSize(10)
                .fillColor("#000")
                .text(header, tableLeft + columnWidths.slice(0, index).reduce((a, b) => a + b, 0) + cellPadding, tableTop + cellPadding, {
                    width: columnWidths[index] - cellPadding * 2,
                    align: "center"
                });
        });

        // Table Rows
        let yPosition = tableTop + cellHeight;
        orders.forEach((order, index) => {
            const productDetails = order.items
                .map(item => `Product: ${item.productName}, Qty: ${item.quantity}, Price: ${item.price}`)
                .join("\n");
        
            const row = [
                index + 1,
                order.date,
                order.userName,
                order.userEmail,
                `${order.addressType}, ${order.city}, ${order.state}, ${order.pincode}`,
                productDetails,
                order.paymentMethod,
                order.couponDiscount,
                order.productDiscount,
                order.subTotal,
                order.netTotal
            ];
        
            // Calculate the maximum cell height for the row
            const cellHeights = row.map((cell, cellIndex) =>
                doc.heightOfString(cell, { width: columnWidths[cellIndex] - cellPadding * 2 })
            );
            const maxRowHeight = Math.max(cellHeight, ...cellHeights) + cellPadding * 2;
            if(yPosition+maxRowHeight>doc.page.height-50){doc.addPage(); yPosition=50}
        
            // Render the row cells
            row.forEach((cell, cellIndex) => {
                doc.rect(
                    tableLeft + columnWidths.slice(0, cellIndex).reduce((a, b) => a + b, 0),
                    yPosition,
                    columnWidths[cellIndex],
                    maxRowHeight
                )
                    .stroke()
                    .fontSize(9)
                    .fillColor("#000")
                    .text(cell, tableLeft + columnWidths.slice(0, cellIndex).reduce((a, b) => a + b, 0) + cellPadding, yPosition + cellPadding, {
                        width: columnWidths[cellIndex] - cellPadding * 2,
                        align: cellIndex === 4 ? "left" : "center" // Align Address to left for better readability
                    });
            });
        
            // Update yPosition for the next row
            yPosition += maxRowHeight;
        

        });  

        doc.end();
    } catch (error) {
        console.error("Error in Creating PDF format sale report", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
};


module.exports = {
    saleFilter,
    saleFilterByDate,
    downloadReport,
    downloadPdfFormat
}