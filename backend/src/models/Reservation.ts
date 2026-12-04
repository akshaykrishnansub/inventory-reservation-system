import mongoose, { Schema } from "mongoose";

const reservationSchema=new Schema({
    userId:{
        type:Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
    items:[
        {
            productId:{
                type:Schema.Types.ObjectId,
                ref:"Product",
                required:true
            },
            quantity:{
                type:Number,
                required:true,
                min:1
            }
        }
    ],
    status:{
        type:String,
        enum:["PENDING","CANCELLED","EXPIRED"],
        default:"PENDING",
        required:true
    },
    expiresAt:{
        type:Date,
        required:true
    },
    idempotencyKey:{
        type:String,
        required:true
    }
},
{
    timestamps:true
})

reservationSchema.index(
    {userId:1,idempotencyKey:1},
    {unique:true}
)

reservationSchema.index(
    {status:1,expiresAt:1}
)

const Reservation=mongoose.model("Reservation",reservationSchema);

export default Reservation;