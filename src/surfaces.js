import * as T from 'three'
import bark from '../assets/surfaces/bark.webp'
import wood from '../assets/surfaces/wood.webp'
import clay from '../assets/surfaces/clay.webp'
import slate from '../assets/surfaces/slate.webp'
import paving from '../assets/surfaces/paving.webp'
import cliff from '../assets/surfaces/cliff.webp'
import masonry from '../assets/surfaces/masonry.webp'
import gravel from '../assets/surfaces/gravel.webp'
import pebbles from '../assets/surfaces/pebbles.webp'
import plaster from '../assets/surfaces/plaster.webp'

const files={bark,wood,clay,slate,paving,cliff,masonry,gravel,pebbles,plaster}

export async function loadSurfaces(uniforms){
 const loader=new T.TextureLoader()
 await Promise.all(Object.entries(files).map(async ([name,url])=>{
  const t=await loader.loadAsync(url)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=4
  uniforms[name]={value:t}
 }))
}
