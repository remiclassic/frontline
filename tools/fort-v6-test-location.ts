import {vi} from 'vitest'
vi.stubGlobal('location',new URL('http://localhost/play.html?camp&fort'))
vi.stubGlobal('navigator',{maxTouchPoints:0})
