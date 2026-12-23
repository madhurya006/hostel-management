#!/usr/bin/env bash
# End-to-end API checks against a running server with the seed data loaded.
#   php -S 127.0.0.1:8000 -t api/public api/public/index.php &
#   bash api/tests/api_test.sh
set -u
BASE=${BASE:-http://127.0.0.1:8000/api}
PASS=0; FAIL=0
S=$(mktemp); A=$(mktemp); X=$(mktemp)   # cookie jars: student, admin, anonymous
D1=$(date -d "+60 days" +%F); D2=$(date -d "+62 days" +%F); D0=$(date -d "+50 days" +%F)

req() { # jar method path [json]
  local jar=$1 m=$2 p=$3 d=${4:-}
  curl -s -o /tmp/body -w '%{http_code}' -b "$jar" -c "$jar" -X "$m" \
    -H 'Content-Type: application/json' -H 'X-Requested-With: fetch' ${d:+-d "$d"} "$BASE$p"
}
check() { # description expected actual
  if [[ "$2" == "$3" ]]; then PASS=$((PASS+1)); echo "  ok   $1"
  else FAIL=$((FAIL+1)); echo "  FAIL $1 (expected $2, got $3): $(head -c 200 /tmp/body)"; fi
}
has() { grep -q "$1" /tmp/body && echo yes || echo no; }

echo "auth"
check "anonymous blocked from student API"  401 "$(req $X GET /student/dashboard)"
check "wrong password rejected"             401 "$(req $S POST /auth/student/login '{"email":"aarav@demo.test","password":"nope"}')"
check "SQL injection attempt rejected"      422 "$(req $S POST /auth/student/login '{"email":"x'"'"' OR 1=1 -- ","password":"x"}')"
check "student login"                       200 "$(req $S POST /auth/student/login '{"email":"aarav@demo.test","password":"Student@123"}')"
check "admin login"                         200 "$(req $A POST /auth/admin/login '{"username":"admin","password":"Admin@123"}')"
check "student cannot use admin API"        403 "$(req $S GET /admin/dashboard)"
check "POST without X-Requested-With (CSRF)" 403 "$(curl -s -o /tmp/body -w '%{http_code}' -b $S -X POST $BASE/auth/logout)"

echo "student"
req $S GET /student/dashboard >/dev/null
check "dashboard shows room 200"            yes "$(has '"room_no":200')"
check "total fees = (910+211)*10"           yes "$(has '"total_fees":11210')"
check "leave in the past rejected"          422 "$(req $S POST /student/leaves '{"leave_from":"2020-01-01","leave_to":"2020-01-02","reason":"old trip"}')"
check "leave end before start rejected"     422 "$(req $S POST /student/leaves "{\"leave_from\":\"$D1\",\"leave_to\":\"$D0\",\"reason\":\"trip home\"}")"
check "apply for leave"                     200 "$(req $S POST /student/leaves "{\"leave_from\":\"$D1\",\"leave_to\":\"$D2\",\"reason\":\"Sister graduation\",\"regNo\":\"HS2402\"}")"
LEAVE=$(grep -o '"id":[0-9]*' /tmp/body | cut -d: -f2)
req $S GET /student/leaves >/dev/null
check "leave saved for the session user, ignoring a forged regNo" yes "$(has 'Sister graduation')"
check "raise complaint"                     200 "$(req $S POST /student/tickets '{"type":"complaint","category":"food","description":"Dinner was served cold three days in a row."}')"
TICKET=$(grep -o '"id":[0-9]*' /tmp/body | cut -d: -f2)
check "invalid category rejected"           422 "$(req $S POST /student/tickets '{"type":"complaint","category":"aliens","description":"long enough text"}')"
check "update profile"                      200 "$(req $S PUT /student/profile '{"first_name":"Aarav","middle_name":"","last_name":"Sharma","gender":"Male","contact_no":"9876500009"}')"
check "bad phone rejected"                  422 "$(req $S PUT /student/profile '{"first_name":"A","last_name":"S","gender":"Male","contact_no":"12"}')"
check "wrong current password rejected"     422 "$(req $S PUT /student/password '{"current_password":"bad","new_password":"Another@123"}')"

echo "admin"
req $A GET /admin/dashboard >/dev/null
check "dashboard counts students"           yes "$(has '"students":3')"
check "approve leave"                       200 "$(req $A PATCH /admin/leaves/$LEAVE '{"status":"approved","admin_note":"Approved"}')"
check "resolve ticket"                      200 "$(req $A PATCH /admin/tickets/$TICKET '{"status":"resolved","admin_response":"Kitchen informed"}')"
req $S GET /student/leaves >/dev/null
check "student sees approval"               yes "$(has '"status":"approved","admin_note":"Approved"')"
check "add room"                            200 "$(req $A POST /admin/rooms '{"room_no":401,"seater":1,"fees_per_month":2600}')"
ROOM=$(grep -o '"id":[0-9]*' /tmp/body | cut -d: -f2)
check "duplicate room number -> 409"        409 "$(req $A POST /admin/rooms '{"room_no":401,"seater":1,"fees_per_month":1}')"
BOOK='{"student_id":3,"room_id":'$ROOM',"course_id":1,"food":true,"stay_from":"'$D1'","duration_months":6,"emergency_contact":"9876500100","guardian_name":"Sunil Rao","guardian_relation":"Father","guardian_contact":"9876500200","corr_address":"1 Main St","corr_city":"Pune","corr_state":"Maharashtra","corr_pincode":"411001","perm_address":"1 Main St","perm_city":"Pune","perm_state":"Maharashtra","perm_pincode":"411001"}'
check "allot room to Kabir"                 200 "$(req $A POST /admin/bookings "$BOOK")"
BOOK2=${BOOK/\"student_id\":3/\"student_id\":1}
check "full room rejected"                  422 "$(req $A POST /admin/bookings "$BOOK2")"
check "cannot delete occupied room"         409 "$(req $A DELETE /admin/rooms/$ROOM)"
check "cannot shrink room below occupancy"  422 "$(req $A PUT /admin/rooms/$ROOM '{"room_no":401,"seater":0,"fees_per_month":2600}')"
check "cannot delete course in use"         409 "$(req $A DELETE /admin/courses/1)"
check "admin registers student"             200 "$(req $A POST /admin/students '{"reg_no":"2405","first_name":"Meera","last_name":"Iyer","gender":"Female","contact_no":"9876500005","email":"meera@demo.test","password":"Welcome@123"}')"
check "numeric reg no accepted"             yes "$(has '"id"')"
MEERA=$(grep -o '"id":[0-9]*' /tmp/body | cut -d: -f2)
check "student list"                        200 "$(req $A GET /admin/students)"
check "student detail with booking"         200 "$(req $A GET /admin/students/3)"
check "detail has room 401"                 yes "$(has '"room_no":401')"
check "logout"                              200 "$(req $S POST /auth/logout)"
check "logged out student blocked"          401 "$(req $S GET /student/dashboard)"

echo "room suggestions"
check "suggestions need an admin login"     401 "$(req $X GET '/admin/room-suggestions?student_id=3')"
req $A GET '/admin/room-suggestions?student_id=3&course_id=1&budget=1200&food=1' >/dev/null
check "Kabir (B.Tech, male) gets room 200 first: classmate Aarav" yes "$(php -r '$d=json_decode(stream_get_contents(STDIN),true);$s=$d["suggestions"]??[];echo ($s && ($s[0]["room_no"]??null)==200 && ($s[0]["classmates"]??null)==1)?"yes":"no";' < /tmp/body)"
req $A GET "/admin/room-suggestions?student_id=$MEERA&course_id=1&budget=1200" >/dev/null
check "female student never offered a room with male residents" yes "$(php -r '$d=json_decode(stream_get_contents(STDIN),true);$s=$d["suggestions"]??[];if(!$s)exit("no");foreach($s as $r){if(in_array($r["room_no"]??0,[200,401]))exit("no");}echo "yes";' < /tmp/body)"

echo "throttling"
for i in 1 2 3 4 5; do req $X POST /auth/admin/login '{"username":"admin","password":"x"}' >/dev/null; done
check "6th bad login is throttled"          429 "$(req $X POST /auth/admin/login '{"username":"admin","password":"Admin@123"}')"
rm -f $X; X=$(mktemp)
check "clearing cookies does not reset it"  429 "$(req $X POST /auth/admin/login '{"username":"admin","password":"Admin@123"}')"
check "another account can still sign in"   200 "$(req $X POST /auth/student/login '{"email":"aarav@demo.test","password":"Student@123"}')"

rm -f $S $A $X
echo; echo "$PASS passed, $FAIL failed"
[[ $FAIL -eq 0 ]]
