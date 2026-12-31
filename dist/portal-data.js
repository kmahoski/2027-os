export const papers=[
 ['Attention Is All You Need','Vaswani et al.','2017-06-12','1706.03762','The Transformer replaces recurrence with self-attention. Start with Figure 1 and trace how a single token gathers context.',2],
 ['Scaling Laws for Neural Language Models','Kaplan et al.','2020-01-23','2001.08361','See how cross-entropy loss changed with model size, training data and compute in early language models. Loss is only one measure of progress.',1],
 ['Language Models are Few-Shot Learners','Brown et al.','2020-05-28','2005.14165','Examine the difference between learning a task during training and inferring it from examples in a prompt.',8],
 ['Training Compute-Optimal Large Language Models','Hoffmann et al.','2022-03-29','2203.15556','The Chinchilla study asks how to allocate a fixed compute budget between model parameters and training tokens.',3],
 ['Training language models to follow instructions with human feedback','Ouyang et al.','2022-03-04','2203.02155','Compare human demonstrations and preference rankings in an early alignment pipeline.',6],
 ['Constitutional AI: Harmlessness from AI Feedback','Bai et al.','2022-12-15','2212.08073','Study how principles, self-critique and AI feedback can change assistant behavior. Consider who chooses the principles.',0],
 ['The AI Scientist: Towards Fully Automated Open-Ended Scientific Discovery','Lu et al.','2024-08-12','2408.06292','Investigate a prototype for automated machine learning research and its limits in designing, executing and reviewing experiments.',4],
 ['Measuring AI Ability to Complete Long Tasks','Kwa et al.','2025-03-19','2503.14499','Learn how METR uses the time human experts take on a task to measure the reliability of agents on longer work.',3],
 ['On the Measure of Intelligence','Chollet','2019-11-05','1911.01547','A counterpoint to scale-based forecasts. Compare performance on learned tasks with efficiency at learning unfamiliar ones.',8]
].map(([title,source,date,id,summary,art])=>({type:'Paper',category:'Foundations',url:'https://arxiv.org/abs/'+id,title,source,date,art,summary}))
export const media=[
 ['Interactive','Inside a language model','2027 OS','#token-lab','Adjust temperature, draw tokens and see the effect on the next word.',2],
 ['Podcast','Genie 3 and the world model','Google DeepMind','n5x6yXDj0uo','Hannah Fry explores how a generated world can respond to a person moving through it.',7],
 ['Video','Transformers, the tech behind LLMs','3Blue1Brown','wjZofJX0v4M','A visual walk through the architecture that turns text into predictions.',1],
 ['Interactive','The Singularity','2027 OS','#singularity','A tour through the potential and limits of recursive self-improvement.',9],
 ['Podcast','AI safety with Anca Dragan','Google DeepMind','ZXA2dmFxXmg','What does it mean for a powerful system to do what its users intend?',6],
 ['Video','What is a neural network?','3Blue1Brown','aircAruvnKk','Follow handwritten digits through layers of learned weights and activations.',8],
 ['Podcast','Redefining robotics with Carolina Parada','Google DeepMind','Rgwty6dGsYI','Why physical reasoning and interaction make robotics such a difficult test of generalization.',0],
 ['Video','Attention in transformers, step by step','3Blue1Brown','eMlx5fFNoYc','Visualize queries, keys and values in the attention mechanism.',2],
 ['Essay','On the Biology of a Large Language Model','Transformer Circuits','https://transformer-circuits.pub/2025/attribution-graphs/biology.html','Explore the internal circuits involved in planning and multilingual reasoning.',4],
 ['Podcast','AI drug design with Isomorphic Labs','Google DeepMind','XpIMuCeEtSk','How protein structures and molecular simulation can help scientists design medicines.',4],
 ['Video','How might LLMs store facts?','3Blue1Brown','9-Jl0dxWQs8','Look inside the feed-forward layers of a language model.',3],
 ['Essay','The Building Blocks of Interpretability','Distill','https://distill.pub/2018/building-blocks/','Use interactive diagrams to see what a vision network recognizes.',8],
 ['Video','Building micrograd','Andrej Karpathy','VMj-3S1tku0','Implement a small automatic differentiation engine and train a neural network from first principles.',1],
 ['Essay','How to Use t-SNE Effectively','Distill','https://distill.pub/2016/misread-tsne/','Experiment with clusters and perplexity to see when an embedding plot misleads.',5]
].map(([category,title,source,target,summary,art])=>{
  const video=target.length===11&&!target.startsWith('#')?target:''
  return {category,title,source,summary,art,video,type:'Media',url:video?'https://www.youtube.com/watch?v='+video:target}
})
export const defaults=()=>({saved:[],muted:[],pins:null,custom:[],topics:['Agents','Robotics','Safety','AGI','Self-improvement'],hidden:[],read:[]})
export function isSafeUrl(url){
  if(media.some(v=>v.url===url))return true
  try{const u=new URL(url);return u.protocol==='https:'&&!u.password&&!u.username&&url.length<=3000}catch{return false}
}
export function importPortal(value){
  if(!value)return defaults()
  const result=defaults()
  const check=test=>{if(!test)throw new Error('Invalid portal backup')}
  const strings=(array,limit)=>{check(Array.isArray(array)&&array.every(x=>typeof x==='string'&&x.length<=limit));return [...new Set(array)]}
  result.muted=strings(value.muted,64)
  result.hidden=strings(value.hidden,32)
  if(value.topics)result.topics=strings(value.topics,50).slice(0,12)
  result.read=strings(value.read,3000).slice(0,1500)
  if(value.pins!==null)result.pins=strings(value.pins,3000).filter(isSafeUrl).slice(0,8)
  for(const name of ['saved','custom']){
    result[name]=value[name].map(record=>{
      check(isSafeUrl(record.url)&&typeof record.title==='string'&&record.title.length<=500)
      check(['Article','Media','Paper','Link'].includes(record.type))
      const {title,url,type}=record
      const item={title,url,type}
      for(const key of ['source','category','summary','date','brand'])if(typeof record[key]==='string')item[key]=record[key].slice(0,1000)
      if(Number.isInteger(record.art)&&record.art>=0&&record.art<=9)item.art=record.art
      return item
    })
  }
  return result
}
