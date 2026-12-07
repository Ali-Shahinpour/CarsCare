<?php
declare(strict_types=1);
$user=require_user();
// Reminders are a paid feature: blocked for every method (read/create/edit/delete) on plans without it.
require_feature($user['id'],'reminders');
ensure_app_schema();

/*
 * پیوست یادآور (عکس بیمه‌نامه، کارت معاینه فنی، فاکتور و ...):
 *   POST   /api/reminders/{id}/attachment   (multipart, فیلد file)
 *   DELETE /api/reminders/{id}/attachment
 */
if($id && ($segments[2]??'')==='attachment'){
    if(!user_owns('maintenance_reminders',$id,$user['id']))error_response('یادآور یافت نشد.',404,'not_found');
    if(!column_exists('maintenance_reminders','attachment_path'))error_response('ستون پیوست در دیتابیس وجود ندارد. مایگریشن 003 را اجرا کنید.',500,'schema_missing');
    $dir=uploads_dir();
    $cur=db()->prepare('SELECT attachment_path FROM maintenance_reminders WHERE id=? AND user_id=? LIMIT 1');$cur->execute([$id,$user['id']]);$old=(string)($cur->fetchColumn()?:'');
    $removeOld=function() use($old,$dir){ if($old!==''){ $f=$dir.basename($old); if(is_file($f))@unlink($f);} };
    if($method==='POST'){
        if(!isset($_FILES['file']))error_response('فایلی انتخاب نشده است. اگر فایل بزرگ است، حجم آن را کمتر کنید.',400,'upload_error');
        $file=$_FILES['file'];
        if($file['error']!==UPLOAD_ERR_OK)error_response(upload_error_message((int)$file['error']),400,'upload_error');
        if($file['size']>8*1024*1024)error_response('حجم فایل نباید بیشتر از ۸ مگابایت باشد.',422,'file_too_large');
        $mime=(new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
        $exts=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp','application/pdf'=>'pdf'];
        if(!isset($exts[$mime]))error_response('فرمت فایل مجاز نیست. فقط عکس (JPG، PNG، WEBP) یا PDF.',422,'invalid_file_type');
        $name='doc_'.bin2hex(random_bytes(12)).'.'.$exts[$mime];
        if(!move_uploaded_file($file['tmp_name'],$dir.$name))error_response('ذخیره فایل روی سرور انجام نشد.',500,'storage_error');
        $removeOld();
        db()->prepare('UPDATE maintenance_reminders SET attachment_path=?,updated_at=UTC_TIMESTAMP() WHERE id=? AND user_id=?')->execute([$name,$id,$user['id']]);
        json_response(['success'=>true,'data'=>row('maintenance_reminders',$id,$user['id'])]);
    }
    if($method==='DELETE'){
        $removeOld();
        db()->prepare('UPDATE maintenance_reminders SET attachment_path=NULL,updated_at=UTC_TIMESTAMP() WHERE id=? AND user_id=?')->execute([$id,$user['id']]);
        json_response(['success'=>true,'data'=>row('maintenance_reminders',$id,$user['id'])]);
    }
    error_response('روش درخواست نامعتبر است.',405,'method_not_allowed');
}
if($method==='GET'){
    if($id){$r=row('maintenance_reminders',$id,$user['id']);if(!$r)error_response('یادآور یافت نشد.',404,'not_found');json_response(['success'=>true,'data'=>$r]);}
    $vehicle=$_GET['vehicle_id']??null;$sql='SELECT * FROM maintenance_reminders WHERE user_id=?';$params=[$user['id']];if($vehicle){$sql.=' AND vehicle_id=?';$params[]=$vehicle;}$sql.=' ORDER BY target_date IS NULL, target_date ASC, created_at DESC';$stmt=db()->prepare($sql);$stmt->execute($params);json_response(['success'=>true,'data'=>$stmt->fetchAll()]);
}
if(in_array($method,['POST','PATCH'],true)){
    $d=input();
    if($method==='POST'){$vehicleId=(string)($d['vehicle_id']??'');if(!user_owns('vehicles',$vehicleId,$user['id']))error_response('خودروی انتخاب‌شده معتبر نیست.');$title=clean_string($d['title']??null,150);$type=clean_string($d['reminder_type']??'date',20)??'date';$date=$d['target_date']??null;$mileage=positive_int_or_null($d['target_mileage']??null);if(!$title)error_response('عنوان یادآور را وارد کنید.');if(!in_array($type,['date','mileage','both'],true))error_response('نوع یادآور معتبر نیست.');if(!valid_date($date))error_response('تاریخ یادآور معتبر نیست.');if($type==='date')$mileage=null;if($type==='mileage')$date=null;if($type!=='mileage'&&!$date)error_response('تاریخ یادآور را وارد کنید.');if($type!=='date'&&$mileage===null)error_response('کیلومتر هدف را وارد کنید.');$new=uuid();db()->prepare('INSERT INTO maintenance_reminders (id,vehicle_id,user_id,title,description,reminder_type,target_date,target_mileage,completed) VALUES (?,?,?,?,?,?,?,?,0)')->execute([$new,$vehicleId,$user['id'],$title,clean_string($d['description']??null,2000),$type,$date,$mileage]);json_response(['success'=>true,'data'=>row('maintenance_reminders',$new,$user['id'])],201);}
    if(!$id||!user_owns('maintenance_reminders',$id,$user['id']))error_response('یادآور یافت نشد.',404,'not_found');$fields=[];$vals=[];foreach(['vehicle_id','title','description','reminder_type','target_date','target_mileage','completed'] as $k)if(array_key_exists($k,$d)){ $v=$d[$k];if($k==='vehicle_id'&&!user_owns('vehicles',(string)$v,$user['id']))error_response('خودروی انتخاب‌شده معتبر نیست.');if($k==='title')$v=clean_string($v,150);if($k==='description')$v=clean_string($v,2000);if($k==='reminder_type'&&!in_array($v,['date','mileage','both'],true))error_response('نوع یادآور معتبر نیست.');if($k==='target_date'&&!valid_date($v))error_response('تاریخ یادآور معتبر نیست.');if($k==='target_mileage')$v=positive_int_or_null($v);if($k==='completed')$v=(bool)$v?1:0;$fields[]="$k=?";$vals[]=$v;}if(!$fields)error_response('اطلاعاتی برای ویرایش ارسال نشده است.');$vals[]=$id;$vals[]=$user['id'];if(column_exists('maintenance_reminders','sms_sent_at')&&(array_key_exists('target_date',$d)||array_key_exists('target_mileage',$d)||(array_key_exists('completed',$d)&&!$d['completed'])))$fields[]='sms_sent_at=NULL';db()->prepare('UPDATE maintenance_reminders SET '.implode(',',$fields).',updated_at=UTC_TIMESTAMP() WHERE id=? AND user_id=?')->execute($vals);json_response(['success'=>true,'data'=>row('maintenance_reminders',$id,$user['id'])]);
}
if($id&&$method==='DELETE'){if(!user_owns('maintenance_reminders',$id,$user['id']))error_response('یادآور یافت نشد.',404,'not_found');if(column_exists('maintenance_reminders','attachment_path')){$a=db()->prepare('SELECT attachment_path FROM maintenance_reminders WHERE id=?');$a->execute([$id]);$af=(string)($a->fetchColumn()?:'');if($af!==''&&is_file(uploads_dir().basename($af)))@unlink(uploads_dir().basename($af));}db()->prepare('DELETE FROM maintenance_reminders WHERE id=? AND user_id=?')->execute([$id,$user['id']]);json_response(['success'=>true,'data'=>null]);}
error_response('عملیات یادآور پیدا نشد.',404,'not_found');
