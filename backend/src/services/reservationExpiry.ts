import mongoose from "mongoose";
import { expirePendingReservation, getExpiredReservations, releaseReservedStock } from "./reservationService.js";

export const processExpiredReservations=async()=>{
    const now=new Date();
    const reservations=await getExpiredReservations(now);

    for(const reservation of reservations){
        const session=await mongoose.startSession();

        try{
            await session.startTransaction();

            const expiredReservation=await expirePendingReservation(
                reservation._id.toString(),
                now,
                session
            );

            if(!expiredReservation){
                await session.abortTransaction();
                continue;
            }

            for(const item of reservation.items){
                const result=await releaseReservedStock(
                    item.productId.toString(),
                    item.quantity,
                    session
                )

                if(result.modifiedCount===0){
                    throw new Error("Failed to restore reserved stock");
                }
            }

            await session.commitTransaction();
        }catch(err){
            if(session.inTransaction()){
                await session.abortTransaction();
            }

            console.error("Reservation expiry failed",err);
        }finally{
            await session.endSession();
        }
    }
}

export const startReservationExpiryWorker=()=>{
    processExpiredReservations().catch((err) => {
        console.error("Reservation expiry worker failed:", err);
    });

    setInterval(() => {
        processExpiredReservations().catch((err) => {
            console.error("Reservation expiry worker failed:", err);
        });
    }, 60 * 1000);
}