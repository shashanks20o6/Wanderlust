const express = require("express");
const app = express();
const mongoose = require("mongoose");
const Listing = require("./models/listing.js");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const MONGO_URL = "mongodb://127.0.0.1:27017/wanderlust";
const wrapAsync = require("./utils/wrapAsync.js");
const ExpressError = require("./utils/ExpressError.js");
const {listingSchema}= require("./schema.js");
const Review = require("./models/reviews.js");
const {reviewSchema}= require("./schema.js");


main()
  .then(() => {
    console.log("connected to DB");
  })
  .catch((err) => {
    console.log(err);
  });

async function main() {
  await mongoose.connect(MONGO_URL);
}

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.engine('ejs', ejsMate);
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  res.send("Hi, I am root");
});

const validateListing = (req,res,next)=>{
let {error} = listingSchema.validate(req.body);
 if(error){
  let errMsg = error.details.map((el)=>el.message).join(",");
  throw new ExpressError(400,errMsg);
 }else{
  next();
 }
}

const validateReview = (req,res,next)=>{
  let {error}= reviewSchema.validate(req.body);
  if(error){
    let errMsg = error.details.map((el)=>el.message).join(",");
    throw new ExpressError(400,errMsg);
  }else{
    next();
  }
}

//Index Route
app.get("/listings", wrapAsync(async (req, res) => {
  const allListings = await Listing.find({});
  res.render("listings/index.ejs", { allListings });
}));

app.get("/listings/filter/:price", wrapAsync(async (req, res) => {
  let { price } = req.params;
  const allListings = await Listing.find({ price: { $lte: price } });
  res.render("listings/index.ejs", { allListings });
}));

//new route
app.get("/listings/new", wrapAsync(async (req, res) => {
 
     res.render("listings/new.ejs");
  
  
}));

//Show Route
app.get("/listings/:id", wrapAsync(async (req, res) => {
  let { id } = req.params;
  const listing = await Listing.findById(id).populate("reviews");
  res.render("listings/show.ejs", { listing });
}));

//update route
app.put("/listings/:id",validateListing, wrapAsync(async (req, res) => {
 
  let { id } = req.params;
  await Listing.findByIdAndUpdate(id, { ...req.body.listing });

  res.redirect(`/listings/${id}`)
}));

//delete route
app.delete("/listings/:id", wrapAsync(async (req, res) => {
  let { id } = req.params;
  let deletedListing = await Listing.findByIdAndDelete(id);
  console.log(deletedListing);
  res.redirect("/listings");
}));

//Create Route
app.post("/listings",validateListing,
   wrapAsync(async (req, res, next) => {
 
   const newListing = new Listing(req.body.listing);
  await newListing.save();
  res.redirect("/listings");
 
  
}));

//edit Route
app.get("/listings/:id/edit", wrapAsync(async (req, res) => {
  let { id } = req.params;
  const listing = await Listing.findById(id);
  res.render("listings/edit.ejs", { listing });
}));

//see all route
app.get("/listings", wrapAsync(async (req, res) => {
  const alllistings = await Listing.find({});
  res.status(statusCode).render("Index.ejs", { allListings });

}));

//reviews


//post reviews route
app.post("/listings/:id/reviews",validateReview, wrapAsync(async(req,res)=>{
  let listing = await Listing.findById(req.params.id);
  
  let newReview = new Review(req.body.review);

  listing.reviews.push(newReview);
  await newReview.save();
  await listing.save();
  
  res.redirect(`/listings/${listing._id}`);
}));


//delete review route

app.delete("/listings/:id/reviews/:review_id", wrapAsync(async(req,res)=>{
  let {id,review_id}= req.params;
  await Listing.findByIdAndUpdate(id ,{$pull: {reviews:review_id}});
  await Review.findByIdAndDelete(review_id);
  res.redirect(`/listings/${id}`);
}));

app.all(/.*/,(req,res,next)=>{
  next(new ExpressError(404,"page not found"));
});

app.use((err,req,res, next)=>{
  let{statusCode=500, message="something went wrong "} = err;
  res.render("error.ejs",{err});
});


app.listen(8080, () => {
  console.log("server is listening to port 8080");
});