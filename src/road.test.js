import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLocations,parseRoute,roadFare,samePlace,inPilot,searchRoadPlaces,getRoadRoute,savedEndpoint,mapsDirectionsUrl,compactRoadLabel} from './road.js';
const a={label:'Public stop A',lat:3.07,lon:101.52},b={label:'Public stop B',lat:3.09,lon:101.55};
const point=(label,lat,lon,country='my')=>({properties:{formatted:label,country_code:country},geometry:{type:'Point',coordinates:[lon,lat]}});
const route={features:[{properties:{distance:4623,time:720},geometry:{type:'MultiLineString',coordinates:[[[101.52,3.07],[101.55,3.09]]]}}]};
const osrmRoute={code:'Ok',routes:[{distance:4623,duration:720,geometry:route.features[0].geometry}]};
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
test('search uses Photon with only the submitted public place query',async()=>{
  const result=await searchRoadPlaces('Public stop A',{fetcher:async value=>{
    const url=new URL(value);
    assert.equal(url.hostname,'photon.komoot.io');assert.equal(url.pathname,'/api/');
    assert.equal(url.searchParams.get('q'),'Public stop A');
    assert.ok(url.searchParams.has('bbox'));assert.equal(url.searchParams.has('user'),false);
    return {ok:true,json:async()=>({features:[{properties:{name:'A',countrycode:'my'},geometry:{type:'Point',coordinates:[101.52,3.07]}}]})};
  }});
  assert.equal(result.length,1);
});
test('route request uses ordered OSRM endpoints and rejects invalid places or rate limits',async()=>{
  const calls=[];
  const fetcher=async value=>{
    const url=new URL(value);calls.push(url.pathname);
    assert.equal(url.hostname,'router.project-osrm.org');
    assert.equal(url.searchParams.get('overview'),'full');
    assert.equal(url.searchParams.get('geometries'),'geojson');
    return {ok:true,json:async()=>osrmRoute};
  };
  await getRoadRoute(a,b,{fetcher});await getRoadRoute(b,a,{fetcher});
  assert.deepEqual(calls,[
    '/route/v1/driving/101.52,3.07;101.55,3.09',
    '/route/v1/driving/101.55,3.09;101.52,3.07'
  ]);
  await assert.rejects(getRoadRoute(a,a,{fetcher}),/invalid_endpoints/);
  await assert.rejects(getRoadRoute(a,b,{fetcher:async()=>({ok:false,status:429})}),/rate_limit/);
});
test('Google Maps directions URLs use validated coordinate destinations',()=>{
  const url=new URL(mapsDirectionsUrl(a));
  assert.equal(url.hostname,'www.google.com');
  assert.equal(url.searchParams.get('api'),'1');
  assert.equal(url.searchParams.get('destination'),'3.07,101.52');
  assert.equal(url.searchParams.get('travelmode'),'driving');
  assert.equal(mapsDirectionsUrl({lat:100,lon:0}),'');
});

test('saving road journey endpoints preserves labels and numeric coordinates',()=>{
  assert.deepEqual(savedEndpoint({pickup_label:'Public stop A',pickup_lat:'3.07',pickup_lon:'101.52'},'pickup'),a);
});

test('road planner labels keep the place and street while retaining the full result', () => {
  const address = 'UiTM Shah Alam, Federal Highway, Shah Alam, Selangor';
  const [place] = parseLocations({ features: [point(address, a.lat, a.lon)] });
  assert.equal(compactRoadLabel(place.label), 'UiTM Shah Alam, Federal Highway');
  assert.equal(place.label, address);
});

test('an optional Geoapify key selects Geoapify for search and routing', async () => {
  const key = 'test-key';
  const locations = await searchRoadPlaces(a.label, {
    key,
    fetcher: async url => {
      assert.equal(url.origin, 'https://api.geoapify.com');
      assert.equal(url.pathname, '/v1/geocode/search');
      assert.equal(url.searchParams.get('text'), a.label);
      assert.equal(url.searchParams.get('apiKey'), key);
      return { ok: true, json: async () => ({ features: [point(a.label, a.lat, a.lon)] }) };
    },
  });
  assert.equal(locations[0].label, a.label);
  const result = await getRoadRoute(a, b, {
    key,
    fetcher: async url => {
      assert.equal(url.origin, 'https://api.geoapify.com');
      assert.equal(url.pathname, '/v1/routing');
      assert.equal(url.searchParams.get('waypoints'), '3.07,101.52|3.09,101.55');
      assert.equal(url.searchParams.get('format'), 'geojson');
      return { ok: true, json: async () => route };
    },
  });
  assert.deepEqual(result, parseRoute(route));
});
