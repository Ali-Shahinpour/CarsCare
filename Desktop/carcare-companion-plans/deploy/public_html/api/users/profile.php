<?php
declare(strict_types=1);
$user=require_user();
if($method==='GET'){
    $stmt=db()->prepare('SELECT id,email,full_name,phone,role,created_at,updated_at FROM profiles WHERE id=? LIMIT 1');$stmt->execute([$user['id']]);$row=$stmt->fetch();
    if(!$row) error_response('پروفایل یافت نشد.',404,'not_found'); json_response(['success'=>true,'data'=>$row]);
}
if($method==='PATCH'){
    $data=input();$fullName=clean_string($data['full_name']??null,120);$phone=clean_string($data['phone']??null,30);
    if($fullName!==null && mb_strlen($fullName)<3) error_response('نام باید حداقل ۳ حرف باشد.');
    if($phone!==null){$n=normalize_ir_mobile($phone);if($n===null) error_response('شماره موبایل معتبر نیست.');$phone=$n;}
    db()->prepare('UPDATE profiles SET full_name=?,phone=?,updated_at=UTC_TIMESTAMP() WHERE id=?')->execute([$fullName,$phone,$user['id']]);
    $stmt=db()->prepare('SELECT id,email,full_name,phone,role,created_at,updated_at FROM profiles WHERE id=?');$stmt->execute([$user['id']]);json_response(['success'=>true,'data'=>$stmt->fetch()]);
}
error_response('عملیات پروفایل پیدا نشد.',404,'not_found');
