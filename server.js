const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");
const axios = require("axios");

const app = express();
const PORT = 3000;


// ===============================
// MIDDLEWARE
// ===============================
app.use(cors());
app.use(express.json());


// ===============================
// FRONTEND
// ===============================
app.get("/", (req,res)=>{
    res.sendFile(
        path.join(__dirname,"public","login.html")
    );
});

app.use(express.static(
    path.join(__dirname,"public")
));



// ===============================
// SOCKET SERVER
// ===============================
const server = http.createServer(app);


const io = new Server(server,{
    cors:{
        origin:"*"
    }
});


io.on("connection",(socket)=>{

    console.log("⚡ Connected:",socket.id);


    socket.on("disconnect",()=>{

        console.log("❌ Disconnected");

    });

});




// ===============================
// MYSQL
// ===============================
const db=mysql.createConnection({

    host:"localhost",
    user:"root",
    password:"Mohankrishna@1",
    database:"food_order"

});


db.connect((err)=>{

    if(err){

        console.log("❌ MySQL Error:",err);

    }
    else{

        console.log("✅ MySQL Connected");

    }

});




// ===============================
// LOGIN USING n8n WEBHOOK
// ===============================
app.post("/login",async(req,res)=>{


    const {
        username,
        password
    }=req.body;



    try{


        const webhookResponse = await axios.post(

        "https://mohankrishna11.app.n8n.cloud/webhook-test/0452bd85-1258-4b63-ba7e-f28b706c3ea3",

        {
            username:username,
            password:password
        }

        );



        console.log(
            "n8n DATA:",
            webhookResponse.data
        );



        const user = webhookResponse.data;



        if(
            user.username === username &&
            user.password === password
        ){

            return res.json({

                success:true,
                message:"Login successful"

            });

        }



        res.status(401).json({

            success:false,
            message:"Invalid ID or Password"

        });



    }
    catch(error){


        console.log(
            "Webhook Error:",
            error.message
        );


        res.status(500).json({

            success:false,
            message:"Webhook connection failed"

        });


    }


});
// ===============================
// SAVE ORDER
// ===============================
app.post("/save-order",(req,res)=>{

    const {
        orderId,
        items,
        total,
        method
    } = req.body;


    const customerName = "Mohan";


    if(!orderId || !items || !total || !method){

        return res.status(400).json({

            message:"Missing required fields"

        });

    }



    const orderSQL = `

    INSERT INTO orders
    (order_id, customer_name, payment_method, total)

    VALUES (?,?,?,?)

    `;



    db.query(
        orderSQL,
        [
            orderId,
            customerName,
            method,
            total
        ],

        (err)=>{


            if(err){

                console.log(
                    "Order Insert Error:",
                    err
                );

                return res.status(500).json({

                    message:"Order save failed"

                });

            }



            const itemSQL = `

            INSERT INTO order_items
            (order_id,item_name,price,quantity)

            VALUES (?,?,?,?)

            `;



            items.forEach((item)=>{


                db.query(

                    itemSQL,

                    [
                        orderId,
                        item.name,
                        item.price,
                        item.qty
                    ],

                    (err)=>{

                        if(err)
                        console.log(
                            "Item Error:",
                            err
                        );

                    }

                );


            });



            res.json({

                success:true,
                message:"Order saved",
                orderId:orderId

            });


        }

    );


});




// ===============================
// GET ALL ORDERS
// ===============================
app.get("/get-orders",(req,res)=>{


    const sql = `

    SELECT

    o.order_id,
    o.customer_name,
    o.payment_method,
    o.total,
    o.status,
    o.created_at,

    i.item_name,
    i.quantity,
    i.price

    FROM orders o

    JOIN order_items i

    ON o.order_id=i.order_id

    ORDER BY o.created_at DESC

    `;



    db.query(sql,(err,result)=>{


        if(err){

            console.log(err);

            return res.status(500).json({

                message:"Database error"

            });

        }



        res.json(result);


    });


});




// ===============================
// UPDATE ORDER STATUS
// ===============================
app.post("/update-status",(req,res)=>{


    const {
        orderId,
        status
    } = req.body;



    if(!orderId || !status){

        return res.status(400).json({

            message:"Missing data"

        });

    }




    const sql = `

    UPDATE orders

    SET status=?

    WHERE order_id=?

    `;



    db.query(

        sql,

        [
            status,
            orderId
        ],

        (err)=>{


            if(err){

                console.log(err);

                return res.status(500).json({

                    message:"Status update failed"

                });

            }



            // REAL TIME UPDATE
            io.emit(
                "statusUpdated",
                {
                    orderId,
                    status
                }
            );



            res.json({

                success:true,
                message:"Status updated"

            });


        }

    );


});




// ===============================
// GET SINGLE ORDER STATUS
// ===============================
app.get("/order-status/:orderId",(req,res)=>{


    const orderId=req.params.orderId;



    const sql = `

    SELECT

    order_id,
    status

    FROM orders

    WHERE order_id=?

    `;



    db.query(

        sql,

        [orderId],

        (err,result)=>{


            if(err){

                return res.status(500).json(err);

            }



            if(result.length===0){

                return res.status(404).json({

                    message:"Order not found"

                });

            }



            res.json(result[0]);


        }

    );


});





// ===============================
// SERVER START
// ===============================
server.listen(PORT,()=>{


    console.log(
        `🚀 Server running at http://localhost:${PORT}`
    );


});