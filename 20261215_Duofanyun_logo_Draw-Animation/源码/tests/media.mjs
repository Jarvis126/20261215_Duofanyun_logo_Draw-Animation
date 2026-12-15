import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const dir=new URL('../../生长动画/成片/',import.meta.url)
for(const [tag,w,h,fps] of [['1080p-25fps.mp4',1920,1080,25],['1080p-60fps.mp4',1920,1080,60],['4K-30fps.mp4',3840,2160,30],['预览.gif',960,540,25]]){
 const file=fileURLToPath(new URL('多帆云-Logo生长动画-'+tag,dir))
 assert(fs.existsSync(file),'待生成 '+tag)
 const info=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams','-show_format',file]))
 assert.equal(info.streams.length,1)
 const s=info.streams[0]
 const gif=tag.endsWith('.gif')
 assert.deepEqual([s.codec_name,s.width,s.height,Number(s.nb_frames)],[gif?'gif':'h264',w,h,fps*10])
 assert(Math.abs(Number(info.format.duration)-10)<0.002)
 if(!gif)assert.deepEqual([s.avg_frame_rate,s.color_range,s.color_space,s.color_transfer,s.color_primaries],[fps+'/1','tv','bt709','bt709','bt709'])
 console.log('PASS',tag,s.width,s.height,s.nb_frames,info.format.duration,s.codec_name)
}
