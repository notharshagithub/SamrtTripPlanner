export const SelectTravelList = [
    {
        id:1,
        title: 'Just Me',
        desc: 'A sole traveles in exploration',
        icon: '✈️',
        people:'1 person'
    },
    {
        id:2,
        title: 'A Couple',
        desc: 'Two traveles in tandem',
        icon: '🥂',
        people:'2 people'
    },
    {
        id:3,
        title: 'Family',
        desc: 'A group of fun loving adv',
        icon: '🏡',
        people:'3 to 5 People'
    },
    {
        id:4,
        title: 'Friends',
        desc: 'A bunch of thrill-seekes',
        icon: '⛵',
        people:'5 to 10 people'
    }
]

export const SelectBudgetOptions = [
    {
        id:1,
        title: 'Cheap',
        desc: 'Stay conscious of costs',
        icon: '💵',
    },
    {
        id:2,
        title: 'Moderate',
        desc: 'Keep cost on the average side',
        icon: '💰',
    },
    {
        id:3,
        title: 'Luxury',
        desc: 'Dont worry about cost',
        icon: '💸',
    }
]

export const AI_PROMPT = `Generate a travel plan for {location} for {totalDays} days for {traveler} with a {budget} budget.

CRITICAL: Return ONLY valid JSON. No markdown, no code fences, no extra text.

Required JSON structure:
{
  "hotel_options": [
    {
      "name": "Hotel Name",
      "address": "Full Address",
      "price": "Price range or per night",
      "rating": 4.5,
      "description": "Brief description (max 100 chars)",
      "check_in": "YYYY-MM-DD",
      "check_out": "YYYY-MM-DD"
    }
  ],
  "itinerary": [
    {
      "day": "Day 1",
      "plan": [
        {
          "place": "Place Name",
          "details": "Brief details (max 150 chars)",
          "ticket_pricing": "Price or Free",
          "time": "Best time or duration"
        }
      ]
    }
  ]
}

Keep descriptions concise. Generate {totalDays} days of itinerary. Include 3-4 hotel options. Each day should have 3-4 places. Return valid JSON only.`