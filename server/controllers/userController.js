export function getUserData(req,res){
  const {name,email,isAccountVerified} = req.account
  res.json({success:true,userData:{name,email,isAccountVerified}})
}
