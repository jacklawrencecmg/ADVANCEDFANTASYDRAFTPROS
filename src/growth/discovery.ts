import {documentHtml,esc,linksFor,type Candidate,type Pair} from './comparisons'
import type {SeasonSnapshot} from '../season-evidence-builder'
import {MODEL_ID} from '../afdp-value-intelligence'

const guides=[
  ['how-to-value-a-dynasty-trade','How to value a dynasty trade','Start with the best starter each side would actually use. Compare the replacement who would enter your lineup if you moved that starter. A bench upgrade and a starting upgrade can have equal model values but different effects on your team.',
    'Add the assets on each side. Divide the absolute gap by the larger total. A gap below 8% is within the analyzer’s fair range. For a package, also account for the player you would have to cut.','/dynasty-trade-analyzer/'],
  ['dynasty-trade-calculator-guide','How to use the dynasty trade calculator','Select your league format before choosing players. Put outgoing assets on Team A and incoming assets on Team B. Include picks at the correct year and slot. For uncertain slots, run early and late scenarios separately.',
    'Check the FAAB budget before comparing totals. The calculator converts each dollar into 2,000 divided by the larger of the budget and 50. This is a model assumption. Your waiver pool determines what that spending power can buy.','/dynasty-trade-calculator/'],
  ['superflex-strategy','Superflex trade strategy','Count how many quarterbacks your league can start in one week. Compare that demand with the number of starting quarterbacks available on waivers and the managers carrying extra depth.',
    'Before trading away a second starter, inspect the weeks when both quarterbacks have games. Compare your replacement flex option with your current quarterback for those weeks. Value bye-week cover separately.','/rankings/superflex/'],
  ['te-premium-strategy','Tight end premium strategy','Find the extra points per tight end reception in the league settings. Multiply that bonus by projected catches. Do the same for the tight end you could acquire without trading.',
    'The difference between the two bonuses is the incremental scoring edge. In a league that starts two tight ends, compare against the second slot you need to fill. Check whether tight ends are also eligible in your flex.','/rankings/te-premium/'],
  ['idp-dynasty-values','Valuing defensive players in dynasty','Record starting slots for defensive line, linebacker and defensive back. Separate mandatory positions from defensive flex slots. A player eligible at two positions cannot fill both slots in the same lineup.',
    'Compare the points awarded for a solo tackle with a sack or interception. Look for differences in position eligibility on your host. Treat a generic defensive ranking as a starting list until you have checked those scoring rules.','/players/idp/']
]
export function discoveryPages(players:Candidate[],pairs:Pair[],snapshot:SeasonSnapshot,measurement:string) {
  const pages=new Map<string,string>()
  const add=(path:string,title:string,desc:string,body:string)=>pages.set(path,documentHtml(path,title,desc,body,measurement))
  const groups=['QB','RB','WR','TE'].map(pos=>'<h2>'+pos+'</h2><nav>'+pairs.filter(p=>p.a.pos===pos).map(p=>linksFor([p],p.a.slug)).join('')+'</nav>')
  add('/comparisons/','Dynasty player comparisons','Review adjacent same-position AFDP values with observed scoring, projections and both one-quarterback and Superflex estimates.',
    pairs.length?groups.join(''):'<p>Fresh verified comparisons are currently unavailable.</p>')
  const nav=guides.map(([slug,title,desc,copy,target])=>{
    const path='/guides/'+slug+'/'
    add(path,title,desc,'<h2>Apply it to your league</h2><p>'+copy+'</p><nav><a href="'+target+'">Open the related tool</a><a href="/guides/">All strategy guides</a></nav>')
    return '<h2><a href="'+path+'">'+title+'</a></h2><p>'+desc+'</p>'
  })
  add('/guides/','Dynasty strategy guides','Check your lineup requirements, scoring and replacement options before making an offer.',nav.join(''))
  for(const pos of ['QB','RB','WR','TE','IDP']){
    const defense=pos==='IDP'
    const path=defense?'/players/idp/':'/dynasty-'+pos.toLowerCase()+'-rankings/'
    const rows=players.filter(p=>(defense?['DL','LB','DB'].includes(p.pos):p.pos===pos)&&p.tradeVal>0&&p.valuationStatus!=='unavailable')
      .sort((a,b)=>b.tradeVal-a.tradeVal||a.slug.localeCompare(b.slug)).slice(0,32)
    if(!rows.length)throw Error('No ranked players for '+pos)
    const list=rows.map((p,i)=>'<li><a href="/players/'+p.slug+'/">'+esc(p.name)+'</a> · '+esc(p.team)+' '+esc(p.pos)+' · '+p.tradeVal.toLocaleString('en-US')+
      (i?' · '+(rows[i-1].tradeVal-p.tradeVal)+' behind previous':'')+'</li>').join('')
    const links=rows.slice(0,8).flatMap(p=>pairs.filter(pair=>pair.a.slug===p.slug).map(pair=>linksFor([pair],p.slug)))
    add(path,'Dynasty '+pos+' trade value rankings','Compare the gaps between consecutive AFDP estimates for '+(defense?'defensive players. Check your tackle and big-play scoring before using this order.':'12-team PPR, one quarterback and no tight end premium.'),
      '<small>Model '+MODEL_ID+' · '+snapshot.season+' season evidence retrieved '+esc(snapshot.retrievedAt)+' · Archived projections may be used. See each profile for evidence.</small><ol>'+list+'</ol><nav>'+links.join('')+'<a href="/guides/">Strategy guides</a></nav>')
  }
  return pages
}
