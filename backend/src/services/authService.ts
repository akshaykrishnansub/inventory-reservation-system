import User from "../models/User.js"

const findUserByEmail=async(email:string)=>{
    return await User.findOne({email});
}

const createUser=async(userData:{name:string,email:string,passwordHash:string,role:"CUSTOMER"})=>{
    return await User.create(userData);
}

const getUserById=async(userId:string)=>{
    return await User.findById(userId).select("-passwordHash");
}

export {findUserByEmail,createUser,getUserById};