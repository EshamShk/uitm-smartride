import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLocations,parseRoute,roadFare,samePlace,inPilot,searchRoadPlaces,getRoadRoute,savedEndpoint} from './road.js';
const a={label:'Public stop A',lat:3.07,lon:101.52},b={label:'Public stop B',lat:3.09,lon:101.55};
const point=(label,lat,lon,country='my')=>({properties:{formatted:label,country_code:country},geometry:{type:'Point',coordinates:[lon,lat]}});
const route={features:[{properties:{distance:4623,time:720},geometry:{type:'MultiLineString',coordinates:[[[101.52,3.07],[101.55,3.09]]]}}]};
test('location results are validated, local, unique and explicitly selected',()=>{
  assert.deepEqual(parseLocations({features:[point('A',3.07,101.52),point('duplicate',3.07,101.52),point('outside',5,100),point('foreign',3.08,101.53,'sg')]}),[{id:'101.52000,3.07000',label:'A',lat:3.07,lon:101.52}]);
  assert.equal(inPilot(3.07,101.52),true);assert.equal(inPilot(3.07,'101.52'),false);assert.equal(samePlace(a,a),true);assert.equal(samePlace(a,b),false);
});
test('route parser accepts real provider geometry and rejects malformed or out-of-range routes',()=>{
  assert.deepEqual(parseRoute(route),{distanceM:4623,durationS:720,lines:route.features[0].geometry.coordinates});
  assert.throws(()=>parseRoute({features:[]}),/no_route/);
  assert.throws(()=>parseRoute({features:[{properties:{distance:100001,time:90},geometry:route.features[0].geometry}]}),/no_route/);
  assert.throws(()=>parseRoute({features:[{properties:{distance:3,time:1},geometry:{type:'Point',coordinates:[1,2]}}]}),/invalid_response/);
});
test('road fare uses exact provider metres, not schematic zones or fixed fares',()=>{
  assert.deepEqual(roadFare(4623),{total:7.62,perPerson:7.62});
  assert.deepEqual(roadFare(4623,3),{total:7.62,perPerson:2.54});
  assert.deepEqual(roadFare(1000,2),{total:4,perPerson:2});
  assert.throws(()=>roadFare(0),/invalid_fare/);assert.throws(()=>roadFare(4623,0),/invalid_fare/);
});
test('search sends only the explicitly submitted text; no user identity or GPS',async()=>{
  const result=await searchRoadPlaces('Public stop A',{key:'test-key',fetcher:async url=>{
    assert.equal(url.pathname,'/v1/geocode/search');assert.equal(url.searchParams.get('text'),'Public stop A');
    assert.equal(url.searchParams.get('filter'),'countrycode:my');assert.equal(url.searchParams.has('user'),false);
    return {ok:true,json:async()=>({features:[point('A',3.07,101.52)]})};
  }});
  assert.equal(result.length,1);
});
test('route request uses ordered lat/lon endpoints and rejects same place or rate-limit errors',async()=>{
  const calls=[];
  const fetcher=async url=>{calls.push(url.searchParams.get('waypoints'));assert.equal(url.searchParams.get('mode'),'drive');return {ok:true,json:async()=>route}};
  await getRoadRoute(a,b,{key:'test-key',fetcher});await getRoadRoute(b,a,{key:'test-key',fetcher});
  assert.deepEqual(calls,['3.07,101.52|3.09,101.55','3.09,101.55|3.07,101.52']);
  await assert.rejects(getRoadRoute(a,a,{key:'test-key',fetcher}),/invalid_endpoints/);
  await assert.rejects(getRoadRoute(a,b,{key:'test-key',fetcher:async()=>({ok:false,status:429})}),/rate_limit/);
});
test('saving road journey endpoints preserves labels and numeric coordinates',()=>{
  assert.deepEqual(savedEndpoint({pickup_label:'Public stop A',pickup_lat:'3.07',pickup_lon:'101.52'},'pickup'),a);
});
