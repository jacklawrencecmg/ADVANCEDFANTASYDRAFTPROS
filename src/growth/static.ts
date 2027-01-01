import {acquisition,privacyOptOut} from './events'

export function record(type:string) {
  try {
    const env=(import.meta as any).env
    if (privacyOptOut() || !env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_PUBLISHABLE_KEY) return
    const id=localStorage.getItem('fdp_vid') || 'v_'+crypto.randomUUID()
    localStorage.setItem('fdp_vid',id)
    const data=acquisition(localStorage,location.pathname,document.referrer,location.origin)
    void fetch(env.VITE_SUPABASE_URL+'/rest/v1/analytics_events',{
      method:'POST',referrerPolicy:'no-referrer',credentials:'omit',keepalive:true,
      headers:{apikey:env.VITE_SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json',Prefer:'return=minimal'},
      body:JSON.stringify({visitor_id:id,event_type:type,event_data:data})
    }).catch(()=>{})
  } catch { /* Optional telemetry */ }
}
record('page_view')
document.addEventListener('click',event=>{
  const link=(event.target as Element)?.closest('a')
  if(link?.origin===location.origin && new URL(link.href).searchParams.get('signup')==='1') record('growth_signup_click')
})
