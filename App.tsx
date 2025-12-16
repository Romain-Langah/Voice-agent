import React, { useState, useEffect } from 'react';
import LeadForm from './components/LeadForm';
import LiveCallInterface from './components/LiveCallInterface';
import CrmDashboard from './components/CrmDashboard';
import SmsMockup from './components/SmsMockup';
import { UserData, CallStatus, CrmData, SmsData } from './types';
import { GoogleGenAI, Type } from '@google/genai';

const App: React.FC = () => {
  const [step, setStep] = useState<'FORM' | 'CALL'>('FORM');
  const [userData, setUserData] = useState<UserData | null>(null);
  const [callStatus, setCallStatus] = useState<CallStatus>(CallStatus.IDLE);
  const [callDuration, setCallDuration] = useState(0);
  
  // CRM Data State
  const [crmData, setCrmData] = useState<CrmData>({
    callStatus: 'Scheduled',
    demoBooked: '',
    appointmentTime: '',
    interestLevel: '',
    notes: '',
  });

  // SMS State
  const [smsData, setSmsData] = useState<SmsData>({
    visible: false,
    message: '',
  });

  // Timer for active call UI in CRM
  useEffect(() => {
    let interval: number;
    if (callStatus === CallStatus.ACTIVE) {
      interval = window.setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [callStatus]);

  const handleFormSubmit = (data: UserData) => {
    setUserData(data);
    setStep('CALL');
    setCallStatus(CallStatus.ACTIVE);
    setCallDuration(0);
    setCrmData(prev => ({ ...prev, callStatus: 'Live Call' }));
  };

  const analyzeTranscript = async (transcript: string) => {
    if (!userData) return;

    console.log("Analyzing Transcript:", transcript);
    
    // We use standard Flash model for this structured analysis
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Analyze this sales call transcript between Agent Velocity (AI) and ${userData.name}.
            
            TRANSCRIPT:
            ${transcript}
            
            Return a JSON object extracting the following:
            - demoBooked: "Yes" if they agreed to a time, "No" otherwise.
            - appointmentTime: The specific time mentioned (e.g. "Tuesday at 2pm") or "N/A".
            - interestLevel: "High", "Medium", "Low", "Not Interested".
            - notes: A 1-sentence summary of the conversation and the user's main motivation or objection.
            `,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        demoBooked: { type: Type.STRING },
                        appointmentTime: { type: Type.STRING },
                        interestLevel: { type: Type.STRING },
                        notes: { type: Type.STRING },
                    }
                }
            }
        });

        const result = JSON.parse(response.text);
        
        // Update CRM
        setCrmData({
            callStatus: 'Completed',
            demoBooked: result.demoBooked,
            appointmentTime: result.appointmentTime,
            interestLevel: result.interestLevel,
            notes: result.notes
        });

        setCallStatus(CallStatus.COMPLETED);

        // Trigger SMS
        setTimeout(() => {
            let message = "";
            if (result.demoBooked === "Yes") {
                // Customized message for Agent Velocity with zoom link
                message = `Hi ${userData.name}! Your demo is confirmed for ${result.appointmentTime}. Here is your zoom link: https://zoom.us/j/8823719920. See you!`;
            } else {
                message = `Hi ${userData.name}, thanks for chatting! I'll follow up with you next week. If you change your mind, just reply to this text anytime.`;
            }
            setSmsData({ visible: true, message });
        }, 3000);

    } catch (e) {
        console.error("Analysis failed", e);
        setCrmData(prev => ({ ...prev, notes: "Error analyzing call data." }));
        setCallStatus(CallStatus.COMPLETED);
    }
  };

  const handleCallEnd = (transcript: string) => {
    setCallStatus(CallStatus.PROCESSING);
    analyzeTranscript(transcript);
  };

  const resetDemo = () => {
    setStep('FORM');
    setUserData(null);
    setCallStatus(CallStatus.IDLE);
    setCrmData({
        callStatus: '',
        demoBooked: '',
        appointmentTime: '',
        interestLevel: '',
        notes: '',
    });
    setSmsData({ visible: false, message: '' });
  };

  return (
    <div className="font-sans text-gray-900">
      {step === 'FORM' ? (
        <LeadForm onSubmit={handleFormSubmit} />
      ) : (
        <div className="h-screen flex flex-col md:flex-row overflow-hidden">
          {/* Left Side: Live Call */}
          <div className="w-full md:w-1/2 h-1/2 md:h-full relative">
             {callStatus === CallStatus.COMPLETED ? (
                 <div className="h-full flex flex-col items-center justify-center bg-gray-900 text-white">
                     <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center text-4xl mb-6">
                         <i className="fas fa-check"></i>
                     </div>
                     <h2 className="text-2xl font-bold">Call Completed</h2>
                     <button onClick={resetDemo} className="mt-8 px-6 py-3 bg-white text-gray-900 rounded-lg font-medium hover:bg-gray-100 transition">
                        Start New Demo
                     </button>
                 </div>
             ) : (
                userData && <LiveCallInterface userData={userData} onCallEnd={handleCallEnd} />
             )}
          </div>

          {/* Right Side: CRM */}
          <div className="w-full md:w-1/2 h-1/2 md:h-full relative overflow-y-auto">
             {userData && (
                 <CrmDashboard 
                    userData={userData} 
                    crmData={crmData} 
                    status={callStatus}
                    duration={callDuration}
                 />
             )}
          </div>
          
          {/* SMS Overlay */}
          {userData && <SmsMockup data={smsData} userData={userData} />}
        </div>
      )}
    </div>
  );
};

export default App;