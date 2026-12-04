import type { AuthRequest } from "../middleware/auth.middleware.js"
import type {Response} from 'express'
import { createProduct, deleteProduct, getAllProducts, getProductById, updateProduct, updateStock } from "../services/productService.js";

export const createProductController=async(req:AuthRequest,res:Response)=>{
    if(!req.user){
        return res.status(401).json({message:"Authentication Required"});
    }
    try{
        const {name,description,price,totalStock}=req.body;
        if(!name || !description || price===undefined || totalStock===undefined){
            return res.status(400).json({message:"All fields are required"})
        }

        if(typeof price!=="number" || price<0 || typeof totalStock!=="number" || !Number.isInteger(totalStock) || totalStock<0){
            return res.status(400).json({message:"Invalid price or stock value"});
        }

        const product=await createProduct({
            name,
            description,
            price,
            totalStock
        })

        return res.status(201).json({message:"Product created successfully",product})
    }catch(err){
        console.error(err);
        return res.status(500).json({error:"Internal Server error"});
    }
}

export const getAllProductsController=async(req:AuthRequest,res:Response)=>{
    if(!req.user){
        return res.status(401).json({message:"Authentication Required"});
    }
    try{
        const products=await getAllProducts();
        return res.status(200).json({products});
    }catch(err){
        console.error(err);
        return res.status(500).json({error:"Internal Server error"});
    }
}

export const getProductByIdController=async(req:AuthRequest,res:Response)=>{
    if(!req.user){
        return res.status(401).json({message:"Authentication Required"});
    }

    try{
        const {productId}=req.params;
        const product=await getProductById(productId as string);

        if(!product){
            return res.status(404).json({message:"Product not found"});
        }

        return res.status(200).json({product});
    }catch(err){
        console.error(err);
        return res.status(500).json({error:"Internal Server error"});
    }
}

export const updateProductController=async(req:AuthRequest,res:Response)=>{
    if(!req.user){
        return res.status(401).json({message:"Authentication Required"});
    }

    try{
        const {productId}=req.params;
        const {name,description,price}=req.body;

        if(name===undefined && description===undefined && price===undefined){
            return res.status(400).json({message:"At least one field is required"});
        }

        if(price!==undefined && (typeof price!=="number" || price<0)){
            return res.status(400).json({message:"Invalid price"});
        }

        const product=await updateProduct(productId as string,{
            name,
            description,
            price
        })

        if(!product){
            return res.status(404).json({message:"Product not found"});
        }

        return res.status(200).json({message:"Product updated successfully",product})
    }catch(err){
        console.error(err);
        return res.status(500).json({error:"Internal Server error"});
    }
}

export const deleteProductController=async(req:AuthRequest,res:Response)=>{
    if(!req.user){
        return res.status(401).json({message:"Authentication Required"});
    }

    try{
        const {productId}=req.params;
        const product=await deleteProduct(productId as string);

        if(!product){
            return res.status(404).json({message:"Product not found or has active reservations"});
        }

        return res.status(200).json({message:"Product deleted successfully"});
    }catch(err){
        console.error(err);
        return res.status(500).json({error:"Internal Server error"});
    }
}

export const updateStockController=async(req:AuthRequest,res:Response)=>{
    if(!req.user){
        return res.status(401).json({message:"Authentication Required"});
    }

    try{
        const {productId}=req.params;
        const {totalStock}=req.body;

        if(typeof totalStock!=="number" || !Number.isInteger(totalStock) || totalStock < 0){
            return res.status(400).json({message:"Invalid stock value"});
        }

        const product=await updateStock(productId as string,totalStock);

        if(!product){
            return res.status(400).json({message:"Product not found or stock cannot be lower than reserved stock"});
        }

        return res.status(200).json({message:"Stock updated successfully",product});
    }catch(err){
        console.error(err);
        return res.status(500).json({error:"Internal Server Error"});
    }
}