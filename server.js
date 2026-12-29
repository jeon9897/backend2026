//0. .env 환경변수 불러오기
//require('dotenv').config();

//1. express 서버 설정
const express = require('express'); //express 기본 라우팅
const app = express(); //express객체 생성
const port = 9070; //backend 기본 포트번호 설정
const bcrypt = require('bcrypt');//해시 암호화 
const jwt = require('jsonwebtoken'); //인증시 토큰 생성을 위함
const SECRET_KEY = 'test'; //JWT 서명시 사용할 비밀 키

//2. 다른 시스템간 통시을 임시 허용(교차출처공유)
const cors = require('cors'); //특정 출처 주소에서 요청한 내용을 허용해주기 위함.
app.use(cors());

//req.body를 제대로 읽으려면 app.use(cors()); 아래에 app.use(express.json());을 추가해야
app.use(express.json());

//3. mysql DB정보 설정
const mysql = require('mysql');// sql변수 생성
const connection = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

//4. db접속시 에러가 나는 경우와 접속 성공시 메세지 띄우기
connection.connect((err)=>{
  if(err){
    console.log('MYSQL 연결 실패 :', err);
    return;
  }
  console.log('MYSQL DB연결 성공');
});

//5. npm run dev명령어 실행시 콘솔모드에 내용 출력하기
app.listen(port, ()=>{
  console.log('Listening....');//벡엔드 서버 동작중.....
});

//localhost:9070
//6. 방법1. app.get
//0)GET 조회하기 SELECT ~ 
app.get('/',(req, res)=>{
  //특정 경로로 요청된 정보를 처리
  res.json('Excused from Backend');
});

//1-1) 주소창에 localhost:9070/goods
//sql쿼리문을 작성하여 데이터를 조회한 후에 위 주소(localhost:9070/goods)로 데이터 출력확인
app.get('/goods',(req,res)=>{
  connection.query('SELECT * FROM goods ORDER BY goods.g_code DESC', (err, results)=>{
    if(err){
      console.error('쿼리문 오류:',err);
      res.status(500).json({err:'DB 쿼리 오류'});
      return;
    }
    //성공이면
    res.json(results);//DB자료를 json데이터로 가져옴(출력)
  });
});

//1-2) UPDATE 해당 자료 code값을 조회하여 프론트에 출력하기
app.get('/goods/:g_code', (req, res)=>{
  //해당 코드값을 변수에 담는다.
  const g_code = req.params.g_code;

  //g_code에 해당하는 데이터를 조회
  connection.query(
    'SELECT * FROM goods WHERE g_code=?', [g_code],(err, result)=>{
      //자료가 없는 경우
      if(err){
        console.log('조회 오류 : ', err);
        res.status(500).json({err:'상품 조회 실패'});
        return;
      }
      //데이터 조회한 결과값이 없다면
      if(result.length==0){
        res.status(400).json({error:'해당 자료가 존재하지 않습니다.'})
        return;
      }
      //자료가 존재하는 경우
      res.json(result[0]); //하나만 반환함.
    }
  );
});

//2-1) bookstore자료 조회하고 json데이터로 가져오기
app.get('/bookstore',(req, res)=>{
  connection.query('SELECT * FROM book_store', (err, results)=>{
    if(err){ //실패시
      console.error('쿼리문 오류 :', err);
      res.status(500).json({err:'DB 쿼리 오류'});
      return;
    }
    //성공이면
    res.json(results); //DB자료를 json데이터로 가져옴(출력)
  });
});

//2-2) bookstore 해당 code값을 받아 자료를 조회하고 결과를 리턴해줍니다.(수정)
app.get('/bookstore/:code', (req, res)=>{
  //코드값 저장
  const code = req.params.code;
  //쿼리문 실행하여 해당 데이터 조회
  connection.query(
    'SELECT * FROM book_store WHERE code = ?', [code],(err, results)=>{
      if(err){
        console.log('조회 오류 : ', err);
        res.status(500).json({error:'데이터 조회 실패'});
        return;
      }
      if(results.length==0){
        res.status(404).json({error:'해당 자료가 존재하지 않습니다.'});
        return;
      }
      //성공시 데이터 반환함
      res.json(results[0]); //단일값 반환
    }
  )
});

//3-1) fruits 자료 조회하고 json데이터로 가져오기
app.get('/fruits',(req, res)=>{
  connection.query("SELECT * FROM fruits ORDER BY fruits.num DESC", (err, results)=>{
    if(err){
      console.log('쿼리문 오류 :', err);
      res.status(500).json({error:'DB쿼리문 오류'});
      return;
    }
    //json데이터 결과 저장
    res.json(results);
  });
});

//3. fruits 데이터 조회하기
app.get('/fruits/:num',(req, res)=>{
  const num = req.params.num;

  connection.query(
    'SELECT * FROM fruits WHERE num=?',
    [num], (err, result)=>{
      if(err){
        console.log('조회 오류 :', err);
        res.status(500).json({err:'상품 조회 실패'});
        return;
      }
      if(result.length===0){
        res.status(404).json({err:'해당 상품이 존재하지 않습니다.'});
        return;
      }
      res.json(result[0]);//단일 객체로 반환(1개)
    }
  )
});

//2) POST 입력하기 INSERT INTO ~
//app.post
//상단에 app.use(express.json());을 추가해야
//2-1. goods상품 등록하기
app.post('/goods', (req, res)=>{
  //프론트엔드에서 보낸 데이터를 받는다.
  const {g_code, g_name, g_cost} = req.body;

  //데이터 유효성 검사
  if(!g_code||!g_name||!g_cost){
    return res.status(400).json({error:'필수 항목이 누락되었습니다. 다시 확인하세요.'})
  }

  //쿼리문으로 데이터 입력을 실행
  connection.query(
    'INSERT INTO goods (g_code, g_name, g_cost) VALUES (?, ?, ?)', [g_code, g_name, g_cost], (err, result)=>{
      if(err){
        console.log('DB입력 실패 : ', err);
        res.status(500).json({error:'상품 등록 실패'});
        return;
      }
      //입력 성공시 json데이터로 돌려줌
      res.json({success:true, insertId:result.insertId});
    }
  )
});

//2-2. bookstore상품 등록하기
app.post('/bookstore', (req, res)=>{
  const {name, area1, area2, area3, book_cnt, owner_nm, tel_num} = req.body;

  //데이터 유효성 검사
  if(!name||!area1||!area2||!area3||!book_cnt||!owner_nm||!tel_num){
    return res.status(400).json({error:'필수 항목이 누락되었습니다.'});
  }

  //유효성 검사가 통과되면 sql쿼리문으로 db에 데이터를 입력하기 connection.query
  connection.query(
    'INSERT INTO book_store (name, area1, area2, area3, book_cnt, owner_nm, tel_num) VALUES (?, ?, ?, ?, ?, ?, ?)', [name, area1, area2, area3, book_cnt, owner_nm, tel_num],
    (err, result)=>{
      if(err){
        console.log('등록 오류 : ', err);
        res.status(500).json({error:'데이터 등록 실패'});
        return;
      }
      res.json({success:true, insertId:result.insertId})
    }
  )
})

//2-3. fruits상품 등록하기
app.post('/fruits', (req, res)=>{
  const {name, price, color, country}=req.body; //값을 넘겨받음
  if(!name||!price||!color||!country){
  //만약에 하나라도 데이터가 없다면 에러를 띄웁니다.
  return res.status(400).json({error:'필수 항목이 누락되었습니다.'});
  }
  //이상이 없다면(정상적일 경우) 쿼리문을 작성하여 데이터를 입력합니다.
  connection.query(
    'INSERT INTO fruits (name, price, color, country) VALUES (?,?,?,?)', [name, price, color, country],(err, result)=>{
      if(err){
        console.log('등록오류 : ', err);
        res.status(500).json({error:'상품 등록 실패'});
        return
      }//성공시 실행
      res.json({success:true, insertId:result.insertId});
    }
  )
})

//3. DELETE 삭제하기 DELETE FROM ~
//app.delete
//goods 상품 삭제하기 - 삭제는 상품코드(g_code)를 기준으로 삭제합니다.
//1. 해당 코드번호를 받는다.
app.delete('/goods/:g_code',(req, res)=>{ 
  //2. 코드값 저장하기
  const g_code = req.params.g_code; 
  //3. delete문을 사용하여 해당 데이터 삭제
  connection.query(
    'DELETE FROM goods WHERE g_code=?',
    [g_code],

    (err, result)=>{ 
      //4. 실패시 오류 메세지 띄움
      if(err){ 
        console.log('삭제 오류 : ', err);
        res.status(500).json({error : '상품 삭제 실패'});
        return;
      }
      //5. 성공시 json데이터 다시 돌려줌
      res.json({success:true});
    }
  )
});

//2. bookstore데이터 삭제하기
app.delete('/bookstore/:code', (req, res)=>{
  const code = req.params.code;
  connection.query(
    'DELETE FROM book_store where code=?',[code], (err, result)=>{
      if(err){
        console.log('삭제 오류 : ', err);
        res.status(500).json({err:'상품 삭제 실패'});
        return;
      }
      res.json({success:true});
    }
  )
})

//3. fruits데이터 삭제하기
app.delete('/fruits/:num', (req, res)=>{
  //넘벼받은 코드번호 저장
  const num = req.params.num;

  //sql쿼리문 실행
  connection.query(
    'DELETE FROM fruits WHERE num=?', [num],
    (err, result)=>{
      if(err){
        console.log('삭제 오류 : ', err);
        res.status(500).json({error:'상품삭제 실패'});
        return;
      }
      res.json({success:true});
    }
  )
})

//4) PUT 수정하기 UPDATE ~
//app.put
//1. goods 데이터 수정하기
app.put('/goods/:g_code', (req,res)=>{
  const g_code = req.params.g_code;//url주소 뒤에 붙는 파라미터값으로 가져오고
  const {g_name, g_cost} = req.body; //프론트엔드에서 넘겨받은 값

  // 필수 유효성 검사
  if (!g_name || g_cost === undefined || g_cost === null || g_cost === '') {
    return res.status(400).json({error:'필수 항목이 누락되었습니다. 다시 확인하세요.'});
  }

  //update쿼리문으로 데이터 수정합니다.
  connection.query(
    'UPDATE goods SET g_name=?, g_cost=? where g_code=?', [g_name, g_cost, g_code], (err, result)=>{
      if(err){
        console.log('수정 오류:', err);
        res.status(500).json({error:'상품 수정 실패'});
        return;
      }
      res.json({success:true});
    } 
  )
})

//2. bookstore 데이터 수정하기
app.put('/bookstore/update/:code', (req, res)=>{
  const code = req.params.code;
  const {name, area1, area2, area3, book_cnt, owner_nm, tel_num} =  req.body;

  //유효성검사
  if(!name||!area1||!area2||!area3||!book_cnt||!owner_nm||!tel_num){
    return res.status(400).json({err:'필수 항목이 누락되었습니다. 다시 확인 하세요.'});
  }

  //위 검사가 통과되면 쿼리문 실행하여 데이터 수정함
  connection.query(
    `UPDATE book_store SET name=?, area1=?, area2=?, area3=?, book_cnt=?, owner_nm=?, tel_num=?
    WHERE code=?`,
    [name, area1, area2, area3, book_cnt, owner_nm, tel_num, code],(err, result)=>{
      if(err){
        console.log('수정 오류 :', err);
        res.status(500).json({err:'상품 수정 실패'});
        return;
      }
      res.json({success:true});
    }
  )
});


//4. fruits 데이터 수정하기
app.put('/fruits/:num', (req, res)=>{
  const num = req.params.num;
  const {name,price,color,country} = req.body;

  //필수 유효성 검사
  if(!name||!price||!color||!country){
    return res.status(400).json({error:'필수 항목이 누락되었습니다. 다시 확인하세요.'});
  }

  //업데이트 쿼리문 실행하기
  connection.query(
    'UPDATE fruits SET name=?, price=?, color=?, country=? WHERE num=?', [name, price, color, country, num], (err, result)=>{
      if(err){
        console.log('수정 오류 : ', err);
        res.status(500).json({error:'상품 수정하기 실패'});
        return;
      }
      res.json({success:true});
    }
  )
});

// 회원가입 처리
app.post('/register', async(req, res)=>{
  const {username, password} = req.body; //프론트엔드에서 넘겨준 id, password 받기위한 변수

  // 유효성 검사
  if (!username || !password) {
    return res.status(400).json({ error: '아이디와 비밀번호를 모두 입력해 주세요.' });
  }

  try {
    const hash = await bcrypt.hash(password, 10);//패스워드 hash 암호화 시켜서 다시 저장

    //db에 데이터 입력을 위한 쿼리문 작성
    connection.query(
      'INSERT INTO users (username, password) values (?, ?)', [username, hash], (err)=>{
        //실패시 에러를 띄우고 
        if(err){ 
          if(err.code == 'ER_DUP_ENTRY'){
            return res.status(400).json({error:'이미 존재하는 아이디입니다.'});
          }
          return res.status(500).json({error:'회원가입 실패'});
        }
        //성공시 사용자 정보 가져오기
        res.json({success:true});
      }
    );
  } catch (err) {
    console.log('비밀번호 해시 오류 : ', err);
    return res.status(500).json({ error: '서버 오류가 발생하였습니다.' });
  }
});

// 로그인 처리
app.post('/login', (req, res)=>{
  //프론트에서 넘겨받은 body값을 변수에 각각 담아줍니다.
  const {username, password} = req.body;

  //sql쿼리문을 작성하여 데이터가 일치하는지 조회를  합니다.
  connection.query('SELECT * FROM users Where username = ?', [username], async(err, result)=>{
    if(err||result.length===0){ //일치하는 자료가 없는 경우
      return res.status(401).json({
        error:'아이디 또는 비밀번호가 틀렸습니다.'
      });
    }
    //맞으면 해당 데이터 저장
    const user = result[0];//조회된 첫번째 데이터

    //사용자가 입력한 pw, db에 있는 pw와 비교
    const isMatch = await bcrypt.compare(password,user.password);

    if(!isMatch){
      return res.status(401).json({error:'아이디 또는 비밀번호가 틀립니다.'});
    }

    //위 과정에서 id와 pw가 일치하면 토큰을 생성합니다. (1시간)
    const token = jwt.sign({id:user.id, username:username}, SECRET_KEY, {expiresIn:'1h'});

    //토큰발급
    res.json({token});
  });
})

// 회원가입2 처리하기
app.post('/register2', async(req, res)=>{
  const {username, password, tel, email} = req.body;

  // 유효성 검사
  if (!username || !password || !tel || !email) {
    return res.status(400).json({ error: '모든 필수 항목을 입력해 주세요.' });
  }

  //
  try{ //성공시 실행 내용
    const hash = await bcrypt.hash(password, 10); //패스워드를 hash 암호화함.

    connection.query(
      'INSERT INTO users2 (username, password, tel, email) VALUES (?, ?, ?, ?)', [username, hash, tel, email],(err)=>{
        if(err){
          if(err.code == 'ER_DUP_ENTRY'){
            return res.status(400).json({error:'이미 존재하는 아이디입니다.'});
          }
          return res.status(500).json({error:'회원가입 실패'});
        }
        res.json({success:true});
      }
    );
  }catch(err){
    console.log('비밀번호 해시 오류 : ', err);
    return res.status(500).json({error:'서버 오류가 발생하였습니다.'});
  }
});

// 로그인2 처리하기
app.post(
  '/login2', (req, res)=>{
  const {username, password} = req.body;

  connection.query('SELECT * FROM users2 WHERE username=?', [username], async(err, result)=>{
    if(err||result.length===0){ //해당 데이터 없을 경우
      return res.status(401).json({error:'아이디 또는 비밀번호가 틀립니다.'});
    }

    const user = result[0]; //존재하는 데이터 담기
    const isMatch = await bcrypt.compare(password, user.password);

    if(!isMatch){ //입력한 패스워드와 db패스워드가 틀리면
      return res.status(401).json({error:'아이디 또는 비밀번호가 틀립니다.'})
    }

    //맞다면 토큰을 생성 합니다.(1시간)
    const token = jwt.sign({id:user.id, username:user.username}, SECRET_KEY, {expiresIn:'1h'});

    //토큰 발급하기
    res.json({token});
  });
});

// users2 가입자수 조회하기 (count만 반환)
app.get('/api/users2/count', (req, res)=>{
  connection.query('SELECT COUNT(*) AS count FROM users2', (err, results)=>{
    if(err){
      console.error('가입자수 조회 오류 : ', err);
      return res.status(500).json({error:'가입자수 조회 실패'});
    }
    res.json({count: results[0].count});
  });
});


//question 데이터 받아서 DB입력하기
app.post('/api/question', (req, res)=>{
  //1. 변수선언과 값 받아서 sql쿼리문으로 저장
  const {name, phone, email, content}=req.body;

  //2. 유효성검사
  if(!name||!phone||!email||!content){
    //하나라도 없다면 에러를 띄웁니다.
    return res.status(400).json({error:'필수 항목이 누락되었습니다.'});
  }

  //3. 이상이 없다면 데이터베이스에 insert합니다.
  connection.query(
    'INSERT INTO question(name, phone, email, content) VALUES(?, ?, ?, ?)', [name, phone, email, content],
    (err, result)=>{
      if(err){ //에러가 난다면
        console.log('DB입력오류 : ', err);//에러 출력
        res.status(500).json({error:'문의사항 글 등록 실패'});
        return;
      }
      //성공하면
      res.send('문의사항 등록완료');
    }
  )
});

app.get('/api/question',(req, res)=>{
  connection.query('SELECT * FROM question ORDER BY question.id DESC', (err, results)=>{
    if(err){ //에러가 발생한 경우 오류표시
      console.error('쿼리문 오류', err);
      res.status(500).json({error:'쿼리문 오류'});
      return
    }
    //조회가 완료되면
    res.json(results); //json데이터로 받음.

  });
});
