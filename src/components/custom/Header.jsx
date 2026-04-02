import React, { useEffect, useState } from 'react'
import { Button } from '../ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { googleLogout, useGoogleLogin } from '@react-oauth/google';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
} from "@/components/ui/dialog"
import { FcGoogle } from "react-icons/fc";
import axios from 'axios';

function Header() {
  const user = JSON.parse(localStorage.getItem('user'));
  const [openDialog, setOpenDialog] = useState(false);

  useEffect(() => {
    console.log(user)
  })

  const login = useGoogleLogin({
    onSuccess: (res) => GetUserProfile(res),
    onError: (error) => console.log(error)
  })

  const GetUserProfile = (tokenInfo) => {
    axios.get(`https://www.googleapis.com/oauth2/v1/userinfo?access_token=${tokenInfo.access_token}`, {
      headers: {
        Authorization: `Bearer ${tokenInfo.access_token}`,
        Accept: 'application/json',
      },
    }).then((resp) => {
      console.log(resp);
      localStorage.setItem('user', JSON.stringify(resp.data));
      setOpenDialog(false);
      window.location.reload();
    }).catch((error) => {
      console.error("Error fetching user profile: ", error);
    });
  }

  return (
    <div className='shadow-sm flex justify-between items-center px-6'>
      <a href="/">
        <img src="/logo.svg" alt="Logo" />
      </a>
      <div>
        {user ?
          <div className='flex items-center gap-3'>
            <a href="/create-trip">
            <Button variant="outline" className="rounded-full">+ Create Trip</Button>
            </a>
            <a href="/my-trips">
            <Button variant="outline" className="rounded-full">My Trips</Button>
            </a>
            <Popover>
              <PopoverTrigger>             
                <div className="h-[35px] w-[35px] rounded-full bg-gray-200 flex items-center justify-center">
                  {user?.picture ? (
                    <img src={user.picture} alt="Profile" className='h-[35px] w-[35px] rounded-full object-cover' 
                         onError={(e) => { e.target.style.display='none'; e.target.nextSibling.style.display='flex'; }} />
                  ) : null}
                  <div className="h-[35px] w-[35px] rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold text-sm" 
                       style={user?.picture ? {display: 'none'} : {display: 'flex'}}>
                    {user?.name?.charAt(0)?.toUpperCase() || user?.given_name?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                </div>
              </PopoverTrigger>
              <PopoverContent>
                <div className="flex items-center gap-3 p-2">
                  <div className="h-[40px] w-[40px] rounded-full bg-gray-200 flex items-center justify-center">
                    {user?.picture ? (
                      <img src={user.picture} alt="Profile" className='h-[40px] w-[40px] rounded-full object-cover' 
                           onError={(e) => { e.target.style.display='none'; e.target.nextSibling.style.display='flex'; }} />
                    ) : null}
                    <div className="h-[40px] w-[40px] rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold text-lg" 
                         style={user?.picture ? {display: 'none'} : {display: 'flex'}}>
                      {user?.name?.charAt(0)?.toUpperCase() || user?.given_name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                  </div>
                  <div>
                    <h2 className="font-semibold">{user?.name || user?.given_name || 'User'}</h2>
                    <p className="text-sm text-gray-500">{user?.email || 'No email'}</p>
                  </div>
                </div>
                <hr className="my-2" />
                <h2 className='cursor-pointer p-2 hover:bg-gray-100 rounded' onClick={()=>{
                  googleLogout();
                  localStorage.clear();
                  window.location.reload();
                }}>Logout</h2>
              </PopoverContent>
            </Popover>

          </div> : <Button onClick={()=>setOpenDialog(true)}>Sign In</Button>}
      </div>

      <Dialog open={openDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogDescription>
              <img src="/logo.svg" alt="logo" width="100px" className='items-center' />
              <h2 className='font-bold text-lg'>Sign In to check out your travel plan</h2>
              <p>Sign in to the App with Google authentication securely</p>
              <Button
                onClick={login}
                className="w-full mt-6 flex gap-4 items-center">
                <FcGoogle className="h-7 w-7" />Sign in With Google
              </Button>
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>

    </div>
  )
}

export default Header