const next = require('next')
const {randomBytes} = require('node:crypto')
const {AsyncLocalStorage} = require('node:async_hooks')
const store = globalThis.frameFuryPages = new AsyncLocalStorage()
const frontend = next({dev:process.env.FRAME_DEV==='1',dir:process.env.FRAME_BUILD_DIR || process.cwd(),webpack:true})
let ready
function prepare(){return ready ||= frontend.prepare()}
const migrated = new Set(['dashboard','adminDashboard','couponPage','products','product-add','edit-product','category','edit-category','customers','orderList','referal-page','profile','wallet','add-address','edit-address','order-details','order-view','order-statusEdit','checkout','order-success','order-failure','cart','wishList','login','signup','verify-otp','forget-pass-emailVerify','forgotPass-otpVerify','reset-password','change-password','verify-pass-otp','new-password','admin-login','product-details','shopping-page','home','about','contact','page-404','admin-error'])
const privateFields = new Set(['password','hash','googleId','searchHistory','__v','additionalDetails','userDataSecret'])
function safeData(data){
  return JSON.parse(JSON.stringify(data,(key,value)=> privateFields.has(key) || (key==='userId' && Array.isArray(value)) ? undefined : value))
}

function install(app){
  app.use((req,res,nextRoute)=>{
    if(req.path.startsWith('/_next/')) return prepare().then(()=>frontend.getRequestHandler()(req,res)).catch(nextRoute)
    nextRoute()
  })
  app.use((req,res,nextRoute)=>{
    const render = res.render.bind(res)
    res.page = async (view,data={})=>{
      if (!migrated.has(view)) return render(view,data)
      try{
        if(view==='shopping-page') data.wishList=(await require('../models/wishListSchema').findOne({userId:req.user._id}))?.products.map(x=>String(x.productId))||[]
        const page = {view, path:req.originalUrl.split('?')[0], query:{...req.query}, admin:req.originalUrl.startsWith('/admin'),
          customer:req.session.user?.name, cartCount:req.session.cartCount || 0,
          wishListCount:req.session.wishListCount || 0, data:safeData(data)}
        if(req.get('accept')?.includes('application/json')) return res.json(page)
        page.csrf=req.session.csrf ||= randomBytes(32).toString('hex')
        await prepare()
        // Express has already authorized and read this request, including POST-rendered steps.
        req.method='GET'
        req.url='/'
        for (const key of ['rsc','next-router-state-tree','next-router-prefetch','next-url','next-action','x-middleware-subrequest']) delete req.headers[key]
        await store.run(page,()=>frontend.render(req,res,'/',{}))
      }catch(err){nextRoute(err)}
    }
    nextRoute()
  })
}
module.exports={install,frontend}
