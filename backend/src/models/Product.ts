import mongoose, { Schema } from "mongoose";

const productSchema=new Schema({
    name:{
        type:String,
        required:true,
        trim:true
    },
    description:{
        type:String,
        required:true,
        trim:true
    },
    price:{
        type:Number,
        required:true,
        min:0
    },
    totalStock:{
        type:Number,
        required:true,
        min:0
    },
    reservedStock:{
        type:Number,
        required:true,
        default:0,
        min:0
    }
},
{
    timestamps:true
})

const Product=mongoose.model("Product",productSchema);

export default Product;