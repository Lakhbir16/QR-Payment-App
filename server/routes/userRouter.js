const express = require('express')
const router =express.Router()
const db =require('./db')
const { v4: uuidv4 } = require('uuid');
const jwt = require('jsonwebtoken');

const JWT_Secret='admin@905472#e-wallet'  //secret code for salt

router.post('/signup',async (req,res)=>{
    const uuid = uuidv4();
    let user_id=uuid;
   let {name,email,pass,upiId,number,pin}=req.body;

   const Token =jwt.sign({email,user_id},JWT_Secret,{expiresIn:'12h'});

    let query='INSERT INTO USERS (name,email,pass,token,id,upi_id,number,pin) VALUES(?,?,?,?,?,?,?,?)'
    try{
        
        await db.query(query,[name,email,pass,Token,uuid,upiId,number,pin]);
        res.status(201).json({ message: 'User registered successfully.',email:email, token:Token });
    }
    catch(error){
        console.error(error);
        res.status(500).json({ message: 'Internal server error.' });
    }
});




router.post('/login', async (req,res)=>{
    let {email,pass} = req.body
    console.log(req.body);
    
    
    try{
       
      const [data] = await db.query('SELECT * FROM users WHERE email= ?',[email])
      const user=data[0];
      let user_id=user.id;
  
      if(!user || user.pass!== pass){
       return  res.status(200).json({Message:"Invalid Credintials !" })
      }

      const Token =jwt.sign({email,user_id},JWT_Secret,{expiresIn:'12h'});

      db.query('UPDATE users SET token=? WHERE email=?',[Token,email])

     res.status(200).json({Message:"Login Successfull",token:Token})
            
         
    }
    catch(error){
        res.status(404).json({Message:"User not Registered"})
    }
})

router.post('/get-userData',async (req,res)=>{
    let {token} = req.body;
    
    jwt.verify(token,JWT_Secret,async (err,result)=>{
        if(err){
            return res.status(200).json({status:false,message:"Invalid Token"})
        }

        const {email}= result;

        try{
           const [data]= await db.query('SELECT * FROM users WHERE email=?',[email]);

           const publicUserData={
            status:true,
            id:data[0].id,
            name:data[0].name,
            email:data[0].email,
            token:data[0].token,
            upi_id:data[0].upi_id
           }
          
           res.status(200).json(publicUserData);
        }
        catch(err){
            if(err){
                res.status(500).json({message:"Internal server error, check token"})
            }
        }
    })
})

router.post('/check-user-email', async (req, res) => {
    const { email } = req.body;
  
    try {
      if (!email || typeof email !== 'string') {
        return res.status(400).json({ message: 'Invalid email format' });
      }
  
      const [data] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  
      if (data.length > 0) {

        const publicUserData = {
          status: false,
          message: "Please use a new email",
          email: data[0].email,
        };
        return res.status(200).json(publicUserData);
      } else {
        return res.status(200).json({
          status: true,
          message: "Email is available for registration",
        });
      }
    } catch (err) {
      console.error("Error checking email:", err);
      return res.status(500).json({
        message: "Internal Server Error!",
      });
    }
  });
  


router.post('/get-data-by-id',async (req,res)=>{
    let {id}=req.body
    // console.log(req.body)
    try{
        let [data]= await db.query('SELECT * FROM users WHERE id=?',[id]);
         delete data[0].pass;
         delete data[0].token;
        res.status(200).json(data[0])
    }
    catch(err){
        if(err){
            return res.status(400).json({message:"This accout Is not Valid Or Suspanded"})
        }
    }
})

router.post('/check-user-pin',async (req,res)=>{
    let {id,pinCode}=req.body;
    console.log(req.body)

    try{
        const [data] = await db.query('SELECT * FROM users WHERE id= ? AND pin= ?',[id,pinCode])
        const userData=data[0];
        
         
        if(userData){
         res.json({status:true,message:"PIN Mached Successfully !"})
              
        }
        else{
            res.json({status:false,message:"Incorrect PIN Please Check again!"})
        } 
           
      }
      catch(error){
          res.status(404).json({Message:"Something went Wrong !!"})
      }
})

router.post('/get-data-by-upi_id',async (req,res)=>{
    let {upiID}=req.body

    try{
        let [data]= await db.query('SELECT * FROM users WHERE upi_id=?',[upiID]);
         delete data[0].pass;
         delete data[0].token;
         delete data[0].pin;
        res.status(200).json({status:"200",data:data[0]})
    }
    catch(err){
        if(err){
            return res.status(200).json({status:"404",message:"This accout Is not Valid Or Suspanded"})
        }
    }
})

module.exports = router;
