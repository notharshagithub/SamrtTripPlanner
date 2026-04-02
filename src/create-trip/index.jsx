import { Input } from '@/components/ui/input';
import { AI_PROMPT, SelectBudgetOptions, SelectTravelList } from '@/constants/options';
import React, { useEffect, useState } from 'react'
import GooglePlacesAutocomplete from 'react-google-places-autocomplete'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner';
import { chatSession } from '@/service/AIModel';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
} from "@/components/ui/dialog"
import { FcGoogle } from "react-icons/fc";
import { useGoogleLogin } from '@react-oauth/google';
import axios from 'axios';
import { doc, setDoc } from "firebase/firestore";
import { app, db } from '@/service/firebaseConfig';
import { AiOutlineLoading3Quarters } from "react-icons/ai";
import { useNavigate } from 'react-router-dom';

function CreateTrip() {
  const [place, setPlace] = useState();
  const [formData, setFormData] = useState([]);

  const [openDialog, setOpenDialog] = useState(false);

  const [loading, setLoading] = useState(false)

  const navigate = useNavigate();

  const handleInputChange = (name, value) => {

    setFormData({
      ...formData,
      [name]: value
    })
  }

  useEffect(() => {
    console.log(formData)
  }, [formData])

  const onGenerateTrip = async () => {

    const user = localStorage.getItem('user');
    if (!user) {
      setOpenDialog(true)
      return;
    }

    if (!formData?.location || !formData?.noOfDays || !formData?.budget || !formData?.traveler) {
      toast('Please fill all the details')
      return;
    }
    
    if (formData?.noOfDays > 10) {
      toast('Please select a trip duration of 10 days or less')
      return;
    }

    setLoading(true)

    const FINAL_PROMPT = AI_PROMPT
      .replace('{location}', formData?.location?.label)
      .replace('{totalDays}', formData?.noOfDays)
      .replace('{traveler}', formData?.traveler)
      .replace('{budget}', formData?.budget)
      .replace('{budget}', formData?.budget)
      .replace('{totalDays}', formData?.noOfDays)

    // console.log(FINAL_PROMPT)

    const result = await chatSession.sendMessage(FINAL_PROMPT);
    console.log(result?.response?.text());
    setLoading(false)
    SaveAiTrip(result?.response?.text())
  }

  const SaveAiTrip = async (TripData) => {
    setLoading(true)
    const user = JSON.parse(localStorage.getItem('user'))
    const docId = Date.now().toString();

    let parsed;
    try {
      let raw = typeof TripData === 'string' ? TripData : String(TripData || '');
      
      console.log('Raw AI response:', raw);
      
      // Remove markdown code fences and common formatting issues
      raw = raw.replace(/```json|```/g, '').trim();
      raw = raw.replace(/,\s*}/g, '}'); // Remove trailing commas before }
      raw = raw.replace(/,\s*]/g, ']'); // Remove trailing commas before ]
      
      // Extract JSON object - look for proper start and end
      const start = raw.indexOf('{');
      const end = raw.lastIndexOf('}');
      if (start === -1 || end === -1 || end <= start) {
        throw new Error('No valid JSON object found in response');
      }
      raw = raw.slice(start, end + 1);
      
      console.log('Cleaned JSON string:', raw);
      
      // Try to parse
      try {
        parsed = JSON.parse(raw);
      } catch (parseError) {
        console.error('JSON parse error:', parseError);
        console.error('Failed JSON string:', raw);
        
        // If parsing fails, try to salvage by finding the last complete, valid JSON
        console.warn('Initial parse failed, attempting recovery...');
        
        let recovered = false;
        let maxAttempts = Math.min(raw.length, 100); // Limit iterations
        
        // Try progressively shorter substrings from the end
        for (let trimAmount = 1; trimAmount < maxAttempts; trimAmount++) {
          let testString = raw.slice(0, raw.length - trimAmount).trim();
          
          // Skip if doesn't end with } or ]
          if (!testString.endsWith('}') && !testString.endsWith(']')) {
            continue;
          }
          
          // Count braces and brackets to ensure balance
          let braceCount = 0;
          let bracketCount = 0;
          let inString = false;
          let escape = false;
          let valid = true;
          
          for (let i = 0; i < testString.length; i++) {
            const char = testString[i];
            
            if (escape) {
              escape = false;
              continue;
            }
            
            if (char === '\\') {
              escape = true;
              continue;
            }
            
            if (char === '"' && !escape) {
              inString = !inString;
              continue;
            }
            
            if (!inString) {
              if (char === '{') braceCount++;
              else if (char === '}') braceCount--;
              else if (char === '[') bracketCount++;
              else if (char === ']') bracketCount--;
              
              if (braceCount < 0 || bracketCount < 0) {
                valid = false;
                break;
              }
            }
          }
          
          // Check if balanced and valid
          if (valid && braceCount === 0 && bracketCount === 0 && !inString) {
            try {
              parsed = JSON.parse(testString);
              console.log('Successfully recovered truncated JSON (trimmed', trimAmount, 'chars)');
              recovered = true;
              break;
            } catch (recoveryError) {
              // Try next attempt
              continue;
            }
          }
        }
        
        if (!recovered) {
          throw new Error(`JSON parse failed: ${parseError.message}. The AI returned malformed data.`);
        }
      }
      
      // Validate structure
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Invalid JSON structure - not an object');
      }
      
      // Ensure required fields exist (create empty arrays if missing)
      if (!parsed.hotel_options && !parsed.travel_plan?.hotels_options) {
        parsed.hotel_options = [];
      }
      if (!parsed.itinerary && !parsed.travel_plan?.itinerary) {
        parsed.itinerary = [];
      }
      
      // Add check-in/check-out dates to hotels if missing (for Booking.com button)
      const today = new Date();
      const checkIn = new Date(today);
      checkIn.setDate(today.getDate() + 7); // 1 week from now
      const checkOut = new Date(checkIn);
      checkOut.setDate(checkOut.getDate() + parseInt(formData?.noOfDays || 3));
      
      const formatDate = (date) => date.toISOString().split('T')[0];
      const defaultCheckIn = formatDate(checkIn);
      const defaultCheckOut = formatDate(checkOut);
      
      const hotelOptions = parsed.hotel_options || parsed.travel_plan?.hotels_options || [];
      hotelOptions.forEach(hotel => {
        if (!hotel.check_in) hotel.check_in = defaultCheckIn;
        if (!hotel.check_out) hotel.check_out = defaultCheckOut;
      });
      
    } catch (e) {
      console.error('Failed to parse AI JSON:', e);
      console.error('Raw response:', TripData);
      toast('Sorry, the AI returned invalid data. Please try generating the trip again.');
      setLoading(false);
      return;
    }

    try {
      // Add a new document in collection "AITrips"
      await setDoc(doc(db, "AITrips", docId), {
        userSelection: formData,
        tripData: parsed,
        userEmail: user?.email,
        id: docId
      });
      setLoading(false)
      navigate('/view-trip/' + docId)
    } catch (dbError) {
      console.error('Failed to save trip to database:', dbError);
      toast('Failed to save your trip. Please try again.');
      setLoading(false);
    }
  }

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
      onGenerateTrip();
    }).catch((error) => {
      console.error("Error fetching user profile: ", error);
    });
  }


  return (
    <div className='sm:px-10 md:px-32 lg:px-56 px-5 mt-10'>
      <h2 className='font-bold text-3xl'>Tell us your travel preferences🏕️🌴</h2>
      <p className='mt-3 text-gray-500 text-xl'>Just provide some basic information, and our trip planner will generate a customized itinerary based on your preferences.</p>

      <div className='mt-20 flex flex-col gap-10'>
        <div>
          <h2 className='text-xl my-3 font-medium'>What is destination of choice?</h2>
          <GooglePlacesAutocomplete
            apiKey={import.meta.env.VITE_GOOGLE_PLACE_API_KEY}
            selectProps={{
              place,
              onChange: (v) => { setPlace(v); handleInputChange('location', v) }
            }}
          />
        </div>

        <div>
          <h2 className='text-xl my-3 font-medium'>How many days are you planning your trip?</h2>
          <Input placeholder={'Ex.4'} type='number' onChange={(e) => handleInputChange('noOfDays', e.target.value)} />
        </div>


        <div>
          <h2 className='text-xl my-3 font-medium'>What is Your Budget?</h2>
          <div className='grid grid-cols-3 gap-5 mt-5'>
            {SelectBudgetOptions.map((item, index) => (
              <div key={index}
                onClick={() => handleInputChange('budget', item.title)}
                className={`p-4 border cursor-pointer rounded-lg hover:shadow-lg ${formData?.budget == item.title && 'shadow-lg border-black'}`}>
                <h2 className='text-4xl'>{item.icon}</h2>
                <h2 className='font-bold text-lg'>{item.title}</h2>
                <h2 className='text-sm text-gray-500'>{item.desc}</h2>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className='text-xl my-3 font-medium'>Who do you plan on traveling with on your next adventure?</h2>
          <div className='grid grid-cols-3 gap-5 mt-5'>
            {SelectTravelList.map((item, index) => (
              <div key={index}
                onClick={() => handleInputChange('traveler', item.people)}
                className={`p-4 border cursor-pointer rounded-lg hover:shadow-lg ${formData?.traveler == item.people && 'shadow-lg border-black'}`}>
                <h2 className='text-4xl'>{item.icon}</h2>
                <h2 className='font-bold text-lg'>{item.title}</h2>
                <h2 className='text-sm text-gray-500'>{item.desc}</h2>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className='my-10 justify-end flex'>
        <Button disabled={loading} onClick={onGenerateTrip}>
          {loading ? <AiOutlineLoading3Quarters className='h-7 w-7 animate-spin' /> : 'Generate Trip'}
        </Button>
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

export default CreateTrip