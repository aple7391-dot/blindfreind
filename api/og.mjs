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
  const el = {목:'#34C77B',화:'#FF6B4A',토:'#FFC93C',금:'#C3C8D2',수:'#4C7DFF'}[day.slice(-1)] || '#4C7DFF';
  const eye = h('div', {style:{width:34,height:34,borderRadius:17,background:'#fff',display:'flex',alignItems:'center',justifyContent:'center'}}, h('div', {style:{width:18,height:18,borderRadius:9,background:'#191F28'}}));
  const orb = h('div', {style:{width:170,height:170,borderRadius:85,background:el,border:'9px solid #fff',display:'flex',justifyContent:'center',paddingTop:44,gap:20}}, eye, eye);
  const ask = h('div', {style:{width:170,height:170,borderRadius:85,background:'#fff',border:'6px dashed #C3C8D2',marginLeft:-30,display:'flex',alignItems:'center',justifyContent:'center',fontSize:72,fontWeight:800,color:'#8B95A1'}}, '?');
  const tag = (t, bg, fg) => h('div', {key:t,style:{padding:'10px 22px',borderRadius:40,background:bg,color:fg,fontSize:28,fontWeight:700}}, t);
  const card = h('div', {style:{width:'1200px',height:'630px',display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 56px 0 80px',background:'#FFFFFF',color:'#191F28',fontFamily:'sans-serif'}},
    h('div', {style:{width:'560px',display:'flex',flexDirection:'column'}},
      h('div', {style:{fontSize:44,fontWeight:700,color:'#3366FF',marginBottom:32}}, '블라인드 친구 만들기'),
      h('div', {style:{display:'flex',flexDirection:'column',fontSize:88,fontWeight:800,lineHeight:1.15,letterSpacing:-2}}, h('div', null, '나랑은'), h('div', null, '합 몇 점일까?'))),
    h('div', {style:{width:'500px',height:'520px',borderRadius:44,background:'#EEF3FF',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center'}},
      h('div', {style:{display:'flex',alignItems:'center',marginBottom:24}}, orb, ask),
      h('div', {style:{fontSize:64,fontWeight:800,marginBottom:24,letterSpacing:-1}}, name),
      h('div', {style:{display:'flex',gap:8}}, tag(`#${day}`,'#DCE6FF','#1F4FD1'), tag(`#${zodiac}`,'#E5E8EB','#4E5968'), tag(`#${mbti}`,'#FFE9EC','#C8243A'))));
  const image = new ImageResponse(card, {width:1200,height:630});
  const buffer = Buffer.from(await image.arrayBuffer());
  response.statusCode = 200;
  response.setHeader('Content-Type', 'image/png');
  response.setHeader('Cache-Control', 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800');
  response.end(buffer);
};
