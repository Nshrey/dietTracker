// Settings you may need to edit. Everything else lives in app.js.

// Trainer's Google account(s). Must match the list in firestore.rules.
export const TRAINERS = ['bantymasih16@gmail.com'];

export const firebaseConfig = {
  apiKey: "AIzaSyAvs-NkDEcd75niZ6H-ngsPVoUwaitgmgQ",
  authDomain: "diet-tracker-422ff.firebaseapp.com",
  projectId: "diet-tracker-422ff",
  storageBucket: "diet-tracker-422ff.firebasestorage.app",
  messagingSenderId: "827717897441",
  appId: "1:827717897441:web:21fc794dc420951b17bba0"
};

// Standard plan offered when the trainer adds a new client.
export const TEMPLATE = [
  {id:'m0',label:'Early morning',food:'Mixed dry fruits + 2 rice cakes + 2 spoons peanut butter'},
  {id:'m1',label:'Meal 1 · Post-workout',food:'1.5 scoops protein + 1 banana'},
  {id:'m2',label:'Meal 2 · Breakfast',food:'4 chila (rice, moong dal or besan) + 4 eggs (2 whole, 2 whites) + salad'},
  {id:'m3',label:'Meal 3',food:'Coconut water, mosambi juice or orange juice'},
  {id:'m4',label:'Meal 4 · Lunch',food:'100 g rice + 4 boiled eggs (2 whole, 2 whites) + dal + 200 g curd + sabzi (soya, rajma, chole or mix veg) + mixed salad'},
  {id:'m5',label:'Meal 5 · Evening',food:'Protein salad (chole, boiled peanuts, sprouts, vegetables, mixed salad)'},
  {id:'m6',label:'1 hour later',food:'1.5 scoops protein shake'},
  {id:'m7',label:'Meal 6 · Dinner',food:'4 moong dal chila + sabzi or 100 g rice (paneer, soya, chole) + salad'}
];
// Empty slots for someone starting their own plan.
export const STARTER=[{id:'m0',label:'Breakfast',food:''},{id:'m1',label:'Lunch',food:''},{id:'m2',label:'Evening snack',food:''},{id:'m3',label:'Dinner',food:''}];
