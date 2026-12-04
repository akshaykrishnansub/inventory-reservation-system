import type { ClientSession } from "mongoose";
import Reservation from "../models/Reservation.js"
import Product from "../models/Product.js";

//find an existing reservation using the idempotency key
const findReservationIdempotencyKey=async(userId:string,idempotencyKey:string)=>{
    return await Reservation.findOne({userId,idempotencyKey});
}

//Atomically reserve stock if sufficient quantity is available
const reserveProductStock=async(productId:string,quantity:number,session:ClientSession)=>{
    return await Product.findOneAndUpdate(
        {
            _id:productId,
            $expr:{
                $gte:[
                    {$subtract:["$totalStock","$reservedStock"]},
                    quantity
                ]
            }
        },
        {
            $inc:{reservedStock:quantity}
        },
        {
            returnDocument:"after",
            session
        }
    )
}

//Create a reservation
const createReservation=async(
    reservationData:{
        userId:string;
        items:{
            productId:string;
            quantity:number;
        }[];
        expiresAt:Date;
        idempotencyKey:string;
    },
    session:ClientSession
)=>{
    const reservation=new Reservation(reservationData);
    return await reservation.save({session});
}

//Find a reservation ID
const getReservationById=async(reservationId:string)=>{
    return await Reservation.findById(reservationId);
}

const getReservationDetails=async(reservationId:string)=>{
    return await Reservation.findById(reservationId).
    populate("items.productId","name price");
}

//Get reservations belonging to a customer
const getUserReservation=async(userId:string)=>{
    return await Reservation.find({userId}).
    populate("items.productId","name price").
    sort({createdAt:-1});
}

//Get all reservations for admin
const getAllReservations=async()=>{
    return await Reservation.find().sort({createdAt:-1});
}

//Change reservation status from PENDING to CANCELLED
const cancelPendingReservation=async(reservationId:string,session:ClientSession)=>{
    return await Reservation.findOneAndUpdate({
        _id:reservationId,
        status:"PENDING"
    },
    {
        $set:{status:"CANCELLED"}
    },
    {
        returnDocument:"after",
        session
    }
)
}

//Restore reserved stock
const releaseReservedStock=async(productId:string,quantity:number,session:ClientSession)=>{
    return await Product.updateOne(
        {
            _id:productId,
            reservedStock:{$gte:quantity}
        },
        {
            $inc:{reservedStock:-quantity}
        },
        {session}
    )
}

//find reservations that have expired
const getExpiredReservations=async(now:Date)=>{
    return await Reservation.find({
        status:"PENDING",
        expiresAt:{$lte:now}
    })
}

//Change reservation status from PENDING to EXPIRED
const expirePendingReservation=async(
    reservationId:string,now:Date,session:ClientSession
)=>{
    return await Reservation.findOneAndUpdate(
        {
            _id:reservationId,
            status:"PENDING",
            expiresAt:{$lte:now}
        },
        {
            $set:{status:"EXPIRED"}
        },
        {
            returnDocument:"after",
            session
        }
    )
}

export {findReservationIdempotencyKey,reserveProductStock,createReservation,getReservationById,getUserReservation,getAllReservations,cancelPendingReservation,releaseReservedStock,getReservationDetails,getExpiredReservations,expirePendingReservation};