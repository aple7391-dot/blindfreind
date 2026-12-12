import { ImageResponse } from '@vercel/og';
import React from 'react';

const safe = (value, fallback) => (value || fallback).replace(/[<>]/g, '').slice(0, 40);
const h = React.createElement;

export default async function handler(request, response) {
  const url = new URL(request.url, `https://${request.headers.host || 'blindfreind.vercel.app'}`);
  const name = safe(url.searchParams.get('name'), '촉촉한 봄비');
  const day = safe(url.searchParams.get('day'), '계수');
  const zodiac = safe(url.searchParams.get('zodiac'), '물고기자리');
  const mbti = safe(url.searchParams.get('mbti'), 'INFP');
  const card = h('div', {style:{width:'1200px',height:'630px',display:'flex',alignItems:'center',justifyContent:'space-between',padding:'52px 64px',background:'#EEF3FF',color:'#191F28',fontFamily:'sans-serif'}},
    h('div', {style:{width:'500px',height:'100%',display:'flex',flexDirection:'column',justifyContent:'center'}},
      h('div', {style:{fontSize:44,fontWeight:800,marginBottom:62}}, '블라인드 친구 만들기'),
      h('div', {style:{display:'flex',flexDirection:'column',fontSize:48,fontWeight:700,lineHeight:1.28}}, '나와 맞는 친구를', h('br'), '찾고 싶어!')),
    h('div', {style:{width:'500px',height:'526px',borderRadius:34,background:'#fff',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:'28px 24px'}},
      h('div', {style:{width:160,height:160,borderRadius:100,background:'#4C7DFF',border:'12px solid #EEF3FF',display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',fontSize:44,marginBottom:20}}, 'BF'),
      h('div', {style:{fontSize:64,fontWeight:800,marginBottom:18}}, name),
      h('div', {style:{display:'flex',gap:10,marginBottom:22}}, [`#${day}`,`#${zodiac}`,`#${mbti}`].map((tag)=>h('div', {key:tag,style:{padding:'10px 18px',borderRadius:22,background:'#E5E8EB',fontSize:27,color:'#4E5968'}}, tag))),
      h('div', {style:{width:'100%',display:'flex',gap:9}}, [`${day} 일간`,zodiac,mbti].map((fact)=>h('div', {key:fact,style:{flex:1,textAlign:'center',background:'#F2F4F6',borderRadius:14,padding:'16px 5px',fontSize:18,color:'#4E5968'}}, fact)))));
  const image = new ImageResponse(card, {width:1200,height:630});
  const buffer = Buffer.from(await image.arrayBuffer());
  response.statusCode = 200;
  response.setHeader('Content-Type', 'image/png');
  response.setHeader('Cache-Control', 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800');
  response.end(buffer);
};
