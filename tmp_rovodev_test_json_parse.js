// Test JSON parsing logic
const testTruncatedJSON = `{
  "hotel_options": [
    {
      "name": "Hotel Test",
      "address": "123 Street",
      "price": "100",
      "rating": 4.5
    }
  ],
  "itinerary": [
    {
      "day": "Day 1",
      "plan": [
        {
          "place": "Test Place",
          "details": "Test details",
          "ticket_pricing": "Free",
          "time": "Morning"
        },
        {
          "place": "Another Place",
          "details": "Incomplete`;

function parseWithRecovery(raw) {
  // Remove markdown code fences
  raw = raw.replace(/```json|```/g, '').trim();
  
  // Extract JSON object
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('No valid JSON object found in response');
  }
  raw = raw.slice(start, end + 1);
  
  // Try to parse
  try {
    return JSON.parse(raw);
  } catch (parseError) {
    console.log('Initial parse failed, attempting recovery...');
    
    // Find the last valid closing brace before any truncation
    let lastValidEnd = raw.length;
    let braceCount = 0;
    let bracketCount = 0;
    let inString = false;
    let escape = false;
    
    for (let i = 0; i < raw.length; i++) {
      const char = raw[i];
      
      if (escape) {
        escape = false;
        continue;
      }
      
      if (char === '\\') {
        escape = true;
        continue;
      }
      
      if (char === '"') {
        inString = !inString;
        continue;
      }
      
      if (!inString) {
        if (char === '{') braceCount++;
        if (char === '}') braceCount--;
        if (char === '[') bracketCount++;
        if (char === ']') bracketCount--;
        
        // If we have balanced braces and brackets, mark this as a potential valid end
        if (braceCount === 0 && bracketCount === 0 && char === '}') {
          lastValidEnd = i + 1;
        }
      }
    }
    
    if (lastValidEnd < raw.length) {
      raw = raw.slice(0, lastValidEnd);
      console.log('Successfully recovered truncated JSON');
      return JSON.parse(raw);
    } else {
      throw parseError;
    }
  }
}

try {
  const result = parseWithRecovery(testTruncatedJSON);
  console.log('✅ Parsed successfully:', JSON.stringify(result, null, 2));
  console.log('✅ Hotels found:', result.hotel_options?.length || 0);
  console.log('✅ Days found:', result.itinerary?.length || 0);
} catch (e) {
  console.error('❌ Failed:', e.message);
}
