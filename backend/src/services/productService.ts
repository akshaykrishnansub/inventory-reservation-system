import Product from "../models/Product.js"

const createProduct=async(productData:{
    name:string,
    description:string,
    price:number,
    totalStock:number
})=>{
    return await Product.create(productData);
}

const getAllProducts=async()=>{
    return await Product.find();
}

const getProductById=async(productId:string)=>{
    return await Product.findById(productId);
}

const updateProduct=async(productId:string,productData:{name?:string,description?:string,price?:number})=>{
    return await Product.findByIdAndUpdate(productId,productData,{returnDocument:"after",runValidators:true})
}

const deleteProduct=async(productId:string)=>{
    return await Product.findOneAndDelete({
        _id:productId,
        reservedStock:0
    })
}

const updateStock=async(productId:string,totalStock:number)=>{
    return await Product.findOneAndUpdate(
        {
            _id:productId,
            $expr:{
                $gte:[totalStock,"$reservedStock"]
            }
        },
        {
            $set:{totalStock}
        },

        {
            returnDocument:"after",
            runValidators:true
        }
    )
}

export {createProduct,getAllProducts,getProductById,updateProduct,deleteProduct,updateStock}