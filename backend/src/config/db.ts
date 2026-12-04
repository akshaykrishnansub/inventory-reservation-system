import mongoose from "mongoose";


const connectDB=async():Promise<void>=>{
    try{
        await mongoose.connect(process.env.MONGODB_URI as string);
        console.log("MongoDB connected successfully");
    }catch(err){
        console.error("MongoDB connection failed",err);
    }
}

export default connectDB;