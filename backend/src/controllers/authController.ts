import type { Request,Response } from "express"
import { createUser, findUserByEmail, getUserById } from "../services/authService.js";
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import type { AuthRequest } from "../middleware/auth.middleware.js";

const register=async(req:Request,res:Response)=>{
    try{
        const {name,email,password}=req.body;
        if(!name || !email || !password){
            return res.status(400).json({message:"All fields are required"});
        }

        const existingUser=await findUserByEmail(email);
        if(existingUser){
            return res.status(409).json({message:"User already exists"});
        }

        const passwordHash=await bcrypt.hash(password,10);

        const user=await createUser({name,email,passwordHash,role:"CUSTOMER"});

        return res.status(201).json({message:'User Registered Successfully',user:{id:user._id,name:user.name,role:user.role}})
    }catch(err){
        console.error(err);
        return res.status(500).json({error:"Internal Server error"});
    }
}

const login=async(req:Request,res:Response)=>{
    try{
        const {email,password}=req.body;

        if(!email || !password){
            return res.status(400).json({message:'Email and password are required'});
        }

        const user=await findUserByEmail(email);

        if(!user){
            return res.status(401).json({message:"Invalid email or password"});
        }

        const isValidPassword=await bcrypt.compare(password,user.passwordHash);

        if(!isValidPassword){
            return res.status(401).json({message:"Invalid email or password"});
        }

        const token=jwt.sign({userId:user._id.toString(),role:user.role},process.env.JWT_SECRET!,{expiresIn:"1d"});

        res.cookie('token',token,{
            path:'/',
            httpOnly:true,
            secure:process.env.NODE_ENV === "production",
            sameSite:'lax',
            maxAge:1*24*60*60*1000
        })

        return res.status(200).json({message:"Login Successful",accessToken:token,user:{
            id:user._id,
            name:user.name,
            email:user.email,
            role:user.role
        }})
    }catch(err){
        console.error(err);
        return res.status(500).json({error:"Internal Server Error"});
    }
}

const getCurrentUser=async(req:AuthRequest,res:Response)=>{
    if(!req.user){
        return res.status(401).json("Authentication Required");
    }

    try{
        const user=await getUserById(req.user.id);

        if(!user){
            return res.status(404).json({message:"User not found"});
        }

        return res.status(200).json({
            user:{
                id:user._id,
                name:user.name,
                email:user.email,
                role:user.role
            }
        })
    }catch(err){
        console.error(err);
        return res.status(500).json({error:"Internal Server Error"});
    }
}

const logout=async(req:Request,res:Response)=>{
    res.clearCookie("token",{
        path:"/",
        httpOnly:true,
        secure:process.env.NODE_ENV === "production",
        sameSite:"lax"
    });

    return res.status(200).json({message:"Logout Successful"});
}

export {register,login,getCurrentUser,logout};